import React from 'react';

const STATUS_CONFIG = {
  placed: { label: 'Order Placed', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  accepted: { label: 'Order Confirmed', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  preparing: { label: 'Kitchen Preparing', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  ready_for_pickup: { label: 'Ready for Pickup', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  delivery_assigned: { label: 'Driver Assigned', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  picked_up: { label: 'Driver Picked Up', bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  on_the_way: { label: 'Out for Delivery', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  delivered: { label: 'Delivered', bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  cancelled: { label: 'Cancelled', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  refunded: { label: 'Refunded', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' }
};

export const StatusBadge = ({ status, className = '' }) => {
  const config = STATUS_CONFIG[status] || {
    label: status?.replace(/_/g, ' ') || 'Unknown',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200'
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.bg} ${config.text} ${config.border} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse" />
      {config.label}
    </span>
  );
};
