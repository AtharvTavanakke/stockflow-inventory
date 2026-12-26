import React, { useEffect, useState } from 'react';
import { User, Store, Users, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

export function SettingsPage() {
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const isAdmin = hasRole('ADMIN');

  const [shopName, setShopName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [lowStockNote, setLowStockNote] = useState('');
  const [users, setUsers] = useState<UserRow[]>([]);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CASHIER',
  });

  const load = async () => {
    try {
      const sRes = await apiFetch<{
        settings: { shopName: string; currency: string; lowStockNote: string };
      }>('/auth/settings');
      setShopName(sRes.settings.shopName);
      setCurrency(sRes.settings.currency);
      setLowStockNote(sRes.settings.lowStockNote || '');

      if (isAdmin) {
        const uRes = await apiFetch<{ users: UserRow[] }>('/auth/users');
        setUsers(uRes.users);
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/settings', {
        method: 'PUT',
        body: JSON.stringify({ shopName, currency, lowStockNote }),
      });
      showToast('Shop settings saved');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      showToast('User created');
      setNewUser({ name: '', email: '', password: '', role: 'CASHIER' });
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleUser = async (id: string) => {
    try {
      await apiFetch(`/auth/users/${id}/toggle`, { method: 'PATCH' });
      showToast('User status updated');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings & Profile</h1>
        <p className="text-sm text-slate-500">Account details, shop preferences, and user roles</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            My Profile
          </h2>
          <div className="text-sm space-y-1.5">
            <div><span className="text-slate-500">Name:</span> <span className="font-medium">{user?.name}</span></div>
            <div><span className="text-slate-500">Email:</span> <span className="font-medium">{user?.email}</span></div>
            <div><span className="text-slate-500">Role:</span> <span className="font-semibold text-blue-700">{user?.role}</span></div>
          </div>
        </div>

        {/* Shop Settings */}
        <form onSubmit={saveSettings} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Store className="w-4 h-4 text-blue-600" />
            Shop Settings
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Shop Name</label>
            <input
              disabled={!isAdmin}
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <input
                disabled={!isAdmin}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Low-Stock Note</label>
              <input
                disabled={!isAdmin}
                value={lowStockNote}
                onChange={(e) => setLowStockNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>
          {isAdmin && (
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Save Settings
            </button>
          )}
        </form>
      </div>

      {/* Admin User Management */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            User Management (Admin)
          </h2>

          <form onSubmit={createUser} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              required
              placeholder="Full name"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Password"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="STOREKEEPER">STOREKEEPER</option>
              <option value="PURCHASE_STAFF">PURCHASE_STAFF</option>
              <option value="CASHIER">CASHIER</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Add User
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-medium">{u.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">{u.role}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={u.active ? 'OK' : 'INACTIVE'} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {u.id !== user?.id && (
                        <button
                          onClick={() => toggleUser(u.id)}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
