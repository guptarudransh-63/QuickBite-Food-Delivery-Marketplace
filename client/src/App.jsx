import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';

import { Navbar } from './components/Navbar.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { AddressModal } from './components/AddressModal.jsx';

import { Home } from './pages/customer/Home.jsx';
import { RestaurantDetail } from './pages/customer/RestaurantDetail.jsx';
import { Checkout } from './pages/customer/Checkout.jsx';
import { OrderTracking } from './pages/customer/OrderTracking.jsx';
import { OrderHistory } from './pages/customer/OrderHistory.jsx';
import { Profile } from './pages/customer/Profile.jsx';

import { RestaurantDashboard } from './pages/restaurant/RestaurantDashboard.jsx';
import { DeliveryDashboard } from './pages/delivery/DeliveryDashboard.jsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.jsx';

import { Login } from './pages/auth/Login.jsx';
import { Register } from './pages/auth/Register.jsx';

// Role Protected Route Helper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !user.roles.includes('admin') && !allowedRoles.some(r => user.roles.includes(r))) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const AppContent = () => {
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Navbar onOpenAddressModal={() => setAddressModalOpen(true)} />
      <CartDrawer />
      <AddressModal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
      />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/restaurant/:id" element={<RestaurantDetail />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders/:id/track" element={<OrderTracking />} />
          <Route path="/orders" element={<OrderHistory />} />
          <Route path="/profile" element={<Profile />} />

          {/* Restaurant Management */}
          <Route
            path="/restaurant-dashboard"
            element={
              <ProtectedRoute allowedRoles={['restaurant_owner', 'restaurant_staff']}>
                <RestaurantDashboard />
              </ProtectedRoute>
            }
          />

          {/* Delivery Partner Portal */}
          <Route
            path="/delivery-dashboard"
            element={
              <ProtectedRoute allowedRoles={['delivery_partner']}>
                <DeliveryDashboard />
              </ProtectedRoute>
            }
          />

          {/* Platform Admin */}
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-10 px-4 sm:px-6 lg:px-8 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-white text-sm">Quick<span className="text-brand-500">Bite</span></span>
            <span>• Full-Stack Food Delivery Marketplace</span>
          </div>
          <p className="text-slate-500">
            Engineered with React, Vite, Express, MongoDB & Socket.IO.
          </p>
        </div>
      </footer>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <SocketProvider>
            <AppContent />
          </SocketProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
