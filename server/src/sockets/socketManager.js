let ioInstance = null;

export const initSockets = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    // Client can join an order room to listen to live state
    socket.on('join_order_room', ({ orderId }) => {
      if (orderId) {
        socket.join(`order:${orderId}`);
      }
    });

    socket.on('leave_order_room', ({ orderId }) => {
      if (orderId) {
        socket.leave(`order:${orderId}`);
      }
    });

    // Restaurant staff joining restaurant room for incoming order alerts
    socket.on('join_restaurant_room', ({ restaurantId }) => {
      if (restaurantId) {
        socket.join(`restaurant:${restaurantId}`);
      }
    });

    // Driver or user joining their private room
    socket.on('join_user_room', ({ userId }) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });

    // Delivery location updates (if supported by driver client)
    socket.on('driver_location_update', ({ orderId, coordinates }) => {
      if (orderId && coordinates) {
        io.to(`order:${orderId}`).emit('driver_location_changed', {
          orderId,
          coordinates,
          updatedAt: new Date()
        });
      }
    });

    socket.on('disconnect', () => {
      // client disconnected
    });
  });

  return ioInstance;
};

export const getIO = () => {
  return ioInstance;
};

export const emitOrderUpdate = (order) => {
  if (!ioInstance) return;
  const orderId = order._id.toString();
  const restaurantId = order.restaurant?._id?.toString() || order.restaurant?.toString();
  const customerId = order.customer?._id?.toString() || order.customer?.toString();
  const driverId = order.deliveryPartner?._id?.toString() || order.deliveryPartner?.toString();

  const payload = {
    orderId,
    orderNumber: order.orderNumber,
    status: order.status,
    stateHistory: order.stateHistory,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    deliveryPartner: order.deliveryPartner,
    refund: order.refund,
    updatedAt: order.updatedAt
  };

  // Broadcast to order room
  ioInstance.to(`order:${orderId}`).emit('order_status_updated', payload);

  // Broadcast to customer
  if (customerId) {
    ioInstance.to(`user:${customerId}`).emit('order_status_updated', payload);
  }

  // Broadcast to restaurant
  if (restaurantId) {
    ioInstance.to(`restaurant:${restaurantId}`).emit('restaurant_order_updated', payload);
  }

  // Broadcast to driver
  if (driverId) {
    ioInstance.to(`user:${driverId}`).emit('driver_order_updated', payload);
  }
};

export const emitToRestaurant = (restaurantId, event, data) => {
  if (!ioInstance || !restaurantId) return;
  ioInstance.to(`restaurant:${restaurantId}`).emit(event, data);
};

export const emitToUser = (userId, event, data) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, data);
};

export const broadcastNewDeliveryOffer = (order) => {
  if (!ioInstance) return;
  ioInstance.emit('new_delivery_offer_available', {
    orderId: order._id,
    orderNumber: order.orderNumber,
    restaurantName: order.restaurant?.name,
    restaurantAddress: order.restaurant?.address,
    deliveryAddress: order.deliveryAddress,
    deliveryFeeCents: order.pricingSnapshot?.deliveryFeeCents,
    tipCents: order.pricingSnapshot?.tipCents,
    totalPayoutCents: (order.pricingSnapshot?.deliveryFeeCents || 0) + (order.pricingSnapshot?.tipCents || 0)
  });
};
