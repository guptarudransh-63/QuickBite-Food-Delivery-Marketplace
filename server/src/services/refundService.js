import { Order } from '../models/Order.js';
import { AuditLog } from '../models/AuditLog.js';
import { emitOrderUpdate } from '../sockets/socketManager.js';

/**
 * Refund calculation and execution service
 */
export const calculateEligibleRefund = (order) => {
  const totalCents = order.pricingSnapshot?.totalCents || 0;
  const status = order.status;

  if (['pending_payment', 'payment_failed'].includes(status)) {
    return { eligible: false, amountCents: 0, reason: 'Order was never paid' };
  }

  if (['placed', 'accepted'].includes(status)) {
    // 100% refund before preparation begins
    return {
      eligible: true,
      amountCents: totalCents,
      reason: 'Full refund: cancellation processed before food preparation began'
    };
  }

  if (status === 'preparing') {
    // Partial refund (retains item preparation cost, refunds delivery fee and tip)
    const refundAmount = (order.pricingSnapshot?.deliveryFeeCents || 0) +
                         (order.pricingSnapshot?.tipCents || 0) +
                         Math.round((order.pricingSnapshot?.subtotalCents || 0) * 0.3);
    return {
      eligible: true,
      amountCents: Math.min(refundAmount, totalCents),
      reason: 'Partial refund: kitchen started preparation, refunding delivery, tip, and partial items'
    };
  }

  if (['ready_for_pickup', 'delivery_assigned', 'picked_up', 'on_the_way'].includes(status)) {
    return {
      eligible: false,
      amountCents: 0,
      reason: 'Not eligible for automatic refund: order is prepared and en route. Please contact support.'
    };
  }

  return { eligible: false, amountCents: 0, reason: 'Ineligible order state for automatic refund' };
};

export const executeRefund = async ({ orderId, amountCents, reason, actorId, actorRole }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error('Order not found');
  }

  if (order.refund?.status === 'processed') {
    return { success: true, message: 'Refund was already processed', order };
  }

  const finalAmount = amountCents !== undefined ? amountCents : calculateEligibleRefund(order).amountCents;

  order.refund = {
    amountCents: finalAmount,
    reason: reason || 'Customer cancellation',
    status: 'processed',
    processedAt: new Date()
  };

  order.status = 'refunded';
  order.stateHistory.push({
    fromState: order.status,
    toState: 'refunded',
    actorId,
    actorRole,
    reason: `Refunded $${(finalAmount / 100).toFixed(2)} - ${reason}`,
    timestamp: new Date()
  });

  await order.save();

  await AuditLog.create({
    action: 'REFUND_EXECUTED',
    actorId,
    actorRole,
    targetModel: 'Order',
    targetId: order._id,
    details: { amountCents: finalAmount, reason }
  });

  emitOrderUpdate(order);

  return { success: true, amountCents: finalAmount, order };
};
