import React, { useState, useEffect } from 'react';
import { api } from '../../api/client.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  ShieldAlert,
  Users,
  Store,
  DollarSign,
  TrendingUp,
  RotateCcw,
  History,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, restaurants, disputes, audit
  const [loading, setLoading] = useState(true);

  // Refund modal
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundAmountCents, setRefundAmountCents] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundMessage, setRefundMessage] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsData, usersData, restData, logsData] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/restaurants'),
        api.get('/admin/audit-logs')
      ]);

      if (statsData.success) setStats(statsData.stats);
      if (usersData.success) setUsers(usersData.users);
      if (restData.success) setRestaurants(restData.restaurants);
      if (logsData.success) setAuditLogs(logsData.logs);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublish = async (restaurantId) => {
    try {
      const data = await api.put(`/admin/restaurants/${restaurantId}/toggle-publish`);
      if (data.success) {
        setRestaurants(restaurants.map(r => r._id === restaurantId ? data.restaurant : r));
      }
    } catch (err) {
      alert(err.message || 'Error updating restaurant');
    }
  };

  const handleIssueRefund = async (e) => {
    e.preventDefault();
    if (!refundOrderId) return;
    try {
      setRefundMessage('');
      const data = await api.post(`/admin/orders/${refundOrderId}/refund`, {
        amountCents: refundAmountCents ? Math.round(parseFloat(refundAmountCents) * 100) : undefined,
        reason: refundReason
      });
      if (data.success) {
        setRefundMessage(`Refund of $${((data.amountCents || 0) / 100).toFixed(2)} issued successfully!`);
        setRefundOrderId('');
        setRefundAmountCents('');
        setRefundReason('');
        fetchAdminData();
      }
    } catch (err) {
      alert(err.message || 'Error issuing refund');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-20 bg-white rounded-3xl animate-pulse mb-6" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(n => <div key={n} className="h-32 bg-white rounded-2xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-xl border border-purple-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">Platform Command Center</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Marketplace Health, Operations, User Moderation & Disputes
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'overview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'users' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Users ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('restaurants')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'restaurants' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Restaurants ({restaurants.length})
            </button>
            <button
              onClick={() => setActiveTab('disputes')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'disputes' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Refund Tool
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'audit' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Audit Trail ({auditLogs.length})
            </button>
          </div>
        </div>

        {/* Tab 1: Overview Stats */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gross Merchandise Value</span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  ${(stats.platformGMVCents / 100).toFixed(2)}
                </p>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">Platform gross order value</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Net Platform Revenue</span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  ${(stats.platformRevenueCents / 100).toFixed(2)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Service & platform take-rate</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Orders</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalOrders}</p>
                <p className="text-[11px] text-slate-500 mt-1">Processed across restaurants</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Fleets</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.activeDrivers} Online</p>
                <p className="text-[11px] text-purple-600 font-semibold mt-1">Ready for dispatch</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Users Management */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Registered Platform Users</h2>
              <span className="text-xs text-slate-500">{users.length} total accounts</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Roles</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.roles?.map((r) => (
                            <span key={r} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px]">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Restaurants Management */}
        {activeTab === 'restaurants' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {restaurants.map((rest) => (
              <div key={rest._id} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img src={rest.logoUrl} alt={rest.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">{rest.name}</h3>
                    <p className="text-xs text-slate-500">{rest.cuisines?.join(', ')} • Owner: {rest.owner?.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{rest.address?.street}, {rest.address?.city}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleTogglePublish(rest._id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    rest.isPublished ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {rest.isPublished ? 'Published' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Refund & Dispute Tool */}
        {activeTab === 'disputes' && (
          <div className="max-w-xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Discretionary Refund Override Tool</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Issue immediate full or partial refunds for order complaints or cancellations.
              </p>
            </div>

            {refundMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl">
                ✓ {refundMessage}
              </div>
            )}

            <form onSubmit={handleIssueRefund} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Order ID (MongoDB _id)</label>
                <input
                  type="text"
                  placeholder="e.g. 661f23... from database or URL"
                  value={refundOrderId}
                  onChange={(e) => setRefundOrderId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Refund Amount in USD (optional, leave blank for full amount)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 15.00"
                  value={refundAmountCents}
                  onChange={(e) => setRefundAmountCents(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Administrative Refund</label>
                <input
                  type="text"
                  placeholder="e.g. Food arrived cold / Customer compensation"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-xs shadow-md shadow-purple-600/20"
              >
                Execute Discretionary Refund
              </button>
            </form>
          </div>
        )}

        {/* Tab 5: Audit Trail */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-900">Platform Security & Audit Trail</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log._id} className="p-4 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-brand-600">{log.action}</span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-700">Actor: {log.actorId?.name || log.actorRole}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Target: {log.targetModel} {log.targetId} {log.details && JSON.stringify(log.details)}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
