import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { emitOrderUpdate, emitToUser } from '../sockets/socketManager.js';
import { AuditLog } from '../models/AuditLog.js';

/**
 * Assign an order to a delivery partner atomically.
 * Prevents race condition where two delivery partners try to claim the same order simultaneously.
 */
export const assignOrderToPartner = async ({ orderId, partnerId, assignedByRole = 'delivery_partner', assignedById = null }) => {
  const partner = await User.findById(partnerId);
  if (!partner || !partner.roles.includes('delivery_partner')) {
    throw new Error('Designated user is not a valid delivery partner');
  }

  // Atomic find and update: only match if order status is 'ready_for_pickup' (or 'accepted'/'preparing') and deliveryPartner is null
  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: { $in: ['accepted', 'preparing', 'ready_for_pickup'] },
      deliveryPartner: null
    },
    {
      $set: {
        deliveryPartner: partner._id,
        status: 'delivery_assigned',
        assignedAt: new Date()
      },
      $push: {
        stateHistory: {
          fromState: 'ready_for_pickup',
          toState: 'delivery_assigned',
          actorId: assignedById || partner._id,
          actorRole: assignedByRole,
          reason: `Assigned to delivery partner ${partner.name}`,
          timestamp: new Date()
        }
      }
    },
    { new: true }
  ).populate('restaurant').populate('deliveryPartner', 'name phone deliveryPartnerProfile');

  if (!updatedOrder) {
    throw new Error('Order is no longer available for assignment or has already been accepted by another driver.');
  }

  // Update driver's current order in delivery profile
  await User.findByIdAndUpdate(partner._id, {
    $set: { 'deliveryPartnerProfile.currentOrderId': updatedOrder._id }
  });

  // Audit
  await AuditLog.create({
    action: 'DELIVERY_ASSIGNED',
    actorId: assignedById || partner._id,
    actorRole: assignedByRole,
    targetModel: 'Order',
    targetId: updatedOrder._id,
    details: { partnerId: partner._id, partnerName: partner.name }
  });

  // Real-time broadcast
  emitOrderUpdate(updatedOrder);
  emitToUser(partner._id.toString(), 'delivery_assignment_received', {
    order: updatedOrder
  });

  return updatedOrder;
};

/**
 * Auto-assign an order to the best available online delivery partner.
 */
export const autoAssignDeliveryPartner = async (orderId) => {
  const order = await Order.findById(orderId).populate('restaurant');
  if (!order || order.deliveryPartner) return null;

  // Find all online delivery partners who don't have an active order
  const availablePartners = await User.find({
    roles: 'delivery_partner',
    'deliveryPartnerProfile.isOnline': true,
    'deliveryPartnerProfile.currentOrderId': null
  });

  if (availablePartners.length === 0) {
    console.log(`⚠️ No online delivery partners available for Order ${order.orderNumber}`);
    return null;
  }

  // Score candidate partners based on distance to restaurant (Euclidean approximation)
  const restCoords = order.restaurant.location?.coordinates || [-73.985130, 40.748817];

  let bestPartner = availablePartners[0];
  let minDistance = Infinity;

  for (const partner of availablePartners) {
    const coords = partner.deliveryPartnerProfile?.currentLocation?.coordinates || [-73.985130, 40.748817];
    const dx = coords[0] - restCoords[0];
    const dy = coords[1] - restCoords[1];
    const distSq = dx * dx + dy * dy;

    if (distSq < minDistance) {
      minDistance = distSq;
      bestPartner = partner;
    }
  }

  if (bestPartner) {
    try {
      return await assignOrderToPartner({
        orderId: order._id,
        partnerId: bestPartner._id,
        assignedByRole: 'system'
      });
    } catch (err) {
      console.warn(`Auto-assignment conflict or failed for partner ${bestPartner.name}:`, err.message);
      return null;
    }
  }

  return null;
};
