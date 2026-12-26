import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface Movement {
  id: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
  product: { sku: string; name: string; unit: { abbreviation: string } };
  user: { name: string; role: string };
}

interface Product {
  id: string;
  sku: string;
  name: string;
  currentStock: number;
}

export function MovementsPage() {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const canAdjust = hasRole('ADMIN', 'STOREKEEPER');

  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [reconciled, setReconciled] = useState<boolean | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [adjForm, setAdjForm] = useState({
    productId: '',
    type: 'ADJUSTMENT' as 'ADJUSTMENT' | 'SALE_RETURN' | 'PURCHASE_RETURN',
    quantityChange: 1,
    reason: '',
  });

  const load = async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set('type', typeFilter);

      const [movRes, prodRes, recRes] = await Promise.all([
        apiFetch<{ movements: Movement[] }>(`/movements?${params.toString()}`),
        apiFetch<{ products: Product[] }>('/products'),
        apiFetch<{ allReconciled: boolean }>('/movements/reconcile'),
      ]);
      setMovements(movRes.movements);
      setProducts(prodRes.products);
      setReconciled(recRes.allReconciled);
      if (prodRes.products.length > 0 && !adjForm.productId) {
        setAdjForm((f) => ({ ...f, productId: prodRes.products[0].id }));
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [typeFilter]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/adjustments', {
        method: 'POST',
        body: JSON.stringify(adjForm),
      });
      showToast('Stock adjustment recorded');
      setModalOpen(false);
      setAdjForm((f) => ({ ...f, quantityChange: 1, reason: '' }));
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock Movements & Adjustments</h1>
          <p className="text-sm text-slate-500">Full audit trail of every stock change</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {reconciled !== null && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                reconciled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {reconciled ? 'Ledger Reconciled (100%)' : 'Discrepancy Detected'}
            </span>
          )}
          {canAdjust && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Adjustment / Return
            </button>
          )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
        <label className="text-xs font-semibold text-slate-600">Filter by Type:</label>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Movements</option>
          <option value="OPENING">Opening</option>
          <option value="PURCHASE">Purchase</option>
          <option value="SALE">Sale</option>
          <option value="RETURN">Return</option>
          <option value="ADJUSTMENT">Adjustment</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Qty Change</th>
                <th className="px-4 py-3">Balance After</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {m.product.name} <span className="text-xs text-slate-400">({m.product.sku})</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.type} />
                  </td>
                  <td
                    className={`px-4 py-3 font-semibold ${
                      m.quantity >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {m.product.unit.abbreviation}
                  </td>
                  <td className="px-4 py-3 font-medium">{m.balanceAfter}</td>
                  <td className="px-4 py-3 text-slate-600">{m.reason}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{m.user.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Stock Adjustment / Return</h2>
            <form onSubmit={handleAdjust} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Product *</label>
                <select
                  required
                  value={adjForm.productId}
                  onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} (Current: {p.currentStock})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Operation Type *</label>
                <select
                  value={adjForm.type}
                  onChange={(e) =>
                    setAdjForm({
                      ...adjForm,
                      type: e.target.value as 'ADJUSTMENT' | 'SALE_RETURN' | 'PURCHASE_RETURN',
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
                  <option value="SALE_RETURN">Customer Sale Return (+)</option>
                  <option value="PURCHASE_RETURN">Supplier Purchase Return (-)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quantity Change * (use negative for decrease)
                </label>
                <input
                  type="number"
                  required
                  value={adjForm.quantityChange}
                  onChange={(e) => setAdjForm({ ...adjForm, quantityChange: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
                <textarea
                  required
                  minLength={3}
                  rows={2}
                  value={adjForm.reason}
                  onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
                  placeholder="e.g., Damaged in storage, Stock count correction, Customer return..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                >
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
