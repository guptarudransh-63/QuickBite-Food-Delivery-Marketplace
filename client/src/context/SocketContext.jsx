import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    // Connect to host (proxy handles /socket.io in Vite)
    const newSocket = io('/', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // When user is authenticated, join their private user room
  useEffect(() => {
    if (socket && user?.id) {
      socket.emit('join_user_room', { userId: user.id });
    }
  }, [socket, user]);

  const joinOrderRoom = (orderId) => {
    if (socket && orderId) {
      socket.emit('join_order_room', { orderId });
    }
  };

  const leaveOrderRoom = (orderId) => {
    if (socket && orderId) {
      socket.emit('leave_order_room', { orderId });
    }
  };

  const joinRestaurantRoom = (restaurantId) => {
    if (socket && restaurantId) {
      socket.emit('join_restaurant_room', { restaurantId });
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        joinOrderRoom,
        leaveOrderRoom,
        joinRestaurantRoom
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
