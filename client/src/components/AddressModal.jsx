import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { X, MapPin, Plus, Check } from 'lucide-react';

export const AddressModal = ({ isOpen, onClose }) => {
  const { addresses, selectedAddress, setSelectedAddress, loadAddresses } = useAuth();
  const [showAddForm, setShowAddForm] = useState(false);
  const [street, setStreet] = useState('');
  const [apartment, setApartment] = useState('');
  const [city, setCity] = useState('New York');
  const [state, setState] = useState('NY');
  const [zipCode, setZipCode] = useState('10001');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSelectAddress = (addr) => {
    setSelectedAddress(addr);
    onClose();
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!street || !city || !state || !zipCode) {
      setError('Please fill in all required address fields.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const data = await api.post('/addresses', {
        title: 'Other',
        street,
        apartment,
        city,
        state,
        zipCode,
        deliveryInstructions: instructions,
        isDefault: true
      });

      if (data.success && data.address) {
        await loadAddresses();
        setSelectedAddress(data.address);
        setShowAddForm(false);
        setStreet('');
        setApartment('');
        setInstructions('');
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to save address');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Delivery Address</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl">
              {error}
            </div>
          )}

          {!showAddForm ? (
            <div className="space-y-3">
              {addresses.map((addr) => {
                const isSelected = selectedAddress?._id === addr._id;
                return (
                  <div
                    key={addr._id}
                    onClick={() => handleSelectAddress(addr)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected ? 'border-brand-600 bg-brand-600' : 'border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{addr.title}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {addr.street} {addr.apartment && `, ${addr.apartment}`}
                        </p>
                        <p className="text-xs text-slate-500">
                          {addr.city}, {addr.state} {addr.zipCode}
                        </p>
                        {addr.deliveryInstructions && (
                          <p className="text-[11px] text-amber-700 bg-amber-50 rounded px-2 py-1 mt-2 inline-block">
                            Note: {addr.deliveryInstructions}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                onClick={() => setShowAddForm(true)}
                className="w-full mt-2 py-3 px-4 border border-dashed border-slate-300 hover:border-brand-500 hover:bg-brand-50/40 rounded-xl text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4 text-brand-600" />
                Add New Delivery Address
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreateAddress} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Street Address *</label>
                <input
                  type="text"
                  placeholder="e.g. 350 5th Avenue"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Apartment, Suite, Unit</label>
                <input
                  type="text"
                  placeholder="e.g. Apt 4B"
                  value={apartment}
                  onChange={(e) => setApartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Zip Code</label>
                  <input
                    type="text"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Delivery Instructions</label>
                <textarea
                  placeholder="e.g. Ring code 1234, leave by apartment door"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-md shadow-brand-500/20 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save & Deliver Here'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
