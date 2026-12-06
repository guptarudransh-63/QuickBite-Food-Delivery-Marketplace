import { Order } from '../models/Order.js';
import { emitOrderUpdate } from '../sockets/socketManager.js';
import { AuditLog } from '../models/AuditLog.js';

/**
 * Valid transitions map: fromState -> array of allowed toStates with allowed roles
 */
const TRANSITION_RULES = {
  pending_payment: [
    { to: 'placed', allowedRoles: ['customer', 'admin', 'system'] },
    { to: 'payment_failed', allowedRoles: ['system', 'admin'] },
    { to: 'cancelled', allowedRoles: ['customer', 'admin', 'system'] }
  ],
  placed: [
    { to: 'accepted', allowedRoles: ['restaurant_owner', 'restaurant_staff', 'admin'] },
    { to: 'cancelled', allowedRoles: ['customer', 'restaurant_owner', 'restaurant_staff', 'admin'] }
  ],
  accepted: [
    { to: 'preparing', allowedRoles: ['restaurant_owner', 'restaurant_staff', 'admin'] },
    { to: 'ready_for_pickup', allowedRoles: ['restaurant_owner', 'restaurant_staff', 'admin'] },
    { to: 'cancellation_requested', allowedRoles: ['customer', 'admin'] },
    { to: 'cancelled', allowedRoles: ['restaurant_owner', 'restaurant_staff', 'admin'] }
  ],
  preparing: [
    { to: 'ready_for_pickup', allowedRoles: ['restaurant_owner', 'restaurant_staff', 'admin'] },
    { to: 'cancellation_requested', allowedRoles: ['customer', 'admin'] },
    { to: 'cancelled', allowedRoles: ['admin', 'restaurant_owner'] }
  ],
  ready_for_pickup: [
    { to: 'delivery_assigned', allowedRoles: ['delivery_partner', 'admin', 'system', 'restaurant_owner'] },
    { to: 'picked_up', allowedRoles: ['delivery_partner', 'admin'] },
    { to: 'cancelled', allowedRoles: ['admin'] }
  ],
  delivery_assigned: [
    { to: 'picked_up', allowedRoles: ['delivery_partner', 'admin'] },
    { to: 'ready_for_pickup', allowedRoles: ['delivery_partner', 'admin', 'system'] }, // unassign
    { to: 'cancelled', allowedRoles: ['admin'] }
  ],
  picked_up: [
    { to: 'on_the_way', allowedRoles: ['delivery_partner', 'admin'] },
    { to: 'delivered', allowedRoles: ['delivery_partner', 'admin'] }
  ],
  on_the_way: [
    { to: 'delivered', allowedRoles: ['delivery_partner', 'admin'] }
  ],
  cancellation_requested: [
    { to: 'cancelled', allowedRoles: ['admin', 'restaurant_owner'] },
    { to: 'preparing', allowedRoles: ['restaurant_owner', 'admin'] }, // rejection of cancellation
    { to: 'ready_for_pickup', allowedRoles: ['restaurant_owner', 'admin'] }
  ],
  cancelled: [
    { to: 'refund_pending', allowedRoles: ['system', 'admin'] },
    { to: 'refunded', allowedRoles: ['system', 'admin'] }
  ],
  refund_pending: [
    { to: 'refunded', allowedRoles: ['system', 'admin'] }
  ],
  delivered: [],
  refunded: [],
  payment_failed: []
};

export const canTransition = (fromState, toState, role) => {
  if (role === 'admin') return true;
  const allowedTransitions = TRANSITION_RULES[fromState] || [];
  const rule = allowedTransitions.find(t => t.to === toState);
  if (!rule) return false;
  return rule.allowedRoles.includes(role);
};

export const transitionOrderState = async ({ orderId, toState, actorId, actorRole, reason = '' }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error('Order not found');
  }

  const fromState = order.status;

  if (fromState === toState) {
    return order; // idempotent no-op
  }

  // Terminal states cannot transition unless admin or specific refund flows
  if (['delivered', 'refunded', 'payment_failed'].includes(fromState) && actorRole !== 'admin') {
    throw new Error(`Cannot transition from terminal state "${fromState}" to "${toState}"`);
  }

  const allowed = canTransition(fromState, toState, actorRole);
  if (!allowed) {
    throw new Error(`Invalid state transition from "${fromState}" to "${toState}" for role "${actorRole}"`);
  }

  // Update order status
  order.status = toState;
  order.stateHistory.push({
    fromState,
    toState,
    actorId,
    actorRole,
    reason,
    timestamp: new Date()
  });

  // Timestamp milestones
  if (toState === 'accepted') {
    // default estimated delivery = now + prepTime + 20 mins delivery
    order.estimatedDeliveryAt = new Date(Date.now() + (order.prepTimeMinutes + 20) * 60000);
  } else if (toState === 'picked_up') {
    order.pickedUpAt = new Date();
  } else if (toState === 'delivered') {
    order.deliveredAt = new Date();
  } else if (toState === 'cancelled') {
    order.cancelledAt = new Date();
  }

  await order.save();

  // Audit log
  await AuditLog.create({
    action: 'ORDER_STATE_TRANSITION',
    actorId,
    actorRole,
    targetModel: 'Order',
    targetId: order._id,
    details: { fromState, toState, reason }
  });

  // Broadcast real-time update via Socket.IO
  emitOrderUpdate(order);

  return order;
};
