import React, { useEffect, useState } from 'react';
import { Plus, CheckCircle, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';
import { useCurrency } from '../lib/currency';

interface Purchase {
  id: string;
  referenceNo: string;
  status: string;
  totalAmount: number;
  notes: string | null;
  orderedAt: string;
  receivedAt: string | null;
  supplier: { name: string };
  user: { name: string };
  items: {
    id: string;
    quantity: number;
    unitCost: number;
    lineTotal: number;
    product: { name: string; sku: string; unit: { abbreviation: string } };
  }[];
}

interface Supplier {
  id: string;
  name: string;
  active: boolean;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  costPrice: number;
  active: boolean;
}

export function PurchasesPage() {
  const { showToast } = useToast();
  const { formatMoney } = useCurrency();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [receiveNow, setReceiveNow] = useState(false);
  const [lines, setLines] = useState<{ productId: string; quantity: number; unitCost: number }[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [poRes, supRes, prodRes] = await Promise.all([
        apiFetch<{ purchases: Purchase[] }>('/purchases'),
        apiFetch<{ suppliers: Supplier[] }>('/suppliers'),
        apiFetch<{ products: Product[] }>('/products'),
      ]);
      setPurchases(poRes.purchases);
      setSuppliers(supRes.suppliers.filter((s) => s.active));
      setProducts(prodRes.products.filter((p) => p.active));
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = () => {
    setSupplierId(suppliers[0]?.id || '');
    setNotes('');
    setReceiveNow(false);
    const firstProd = products[0];
    setLines(
      firstProd
        ? [{ productId: firstProd.id, quantity: 10, unitCost: firstProd.costPrice || 1 }]
        : []
    );
    setModalOpen(true);
  };

  const addLine = () => {
    if (!products[0]) return;
    setLines([...lines, { productId: products[0].id, quantity: 1, unitCost: products[0].costPrice || 1 }]);
  };

  const updateLine = (idx: number, patch: Partial<{ productId: string; quantity: number; unitCost: number }>) => {
    setLines(lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const removeLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/purchases', {
        method: 'POST',
        body: JSON.stringify({ supplierId, notes, receiveNow, items: lines }),
      });
      showToast(receiveNow ? 'Purchase created & stock received!' : 'Purchase order created');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleReceive = async (id: string) => {
    try {
      await apiFetch(`/purchases/${id}/receive`, { method: 'POST' });
      showToast('Purchase received — stock & movement ledger updated!');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const totalPreview = lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchases & Receiving</h1>
          <p className="text-sm text-slate-500">Create purchase orders and receive stock into inventory</p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          New Purchase
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading purchases...</div>
        ) : purchases.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No purchase orders yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{po.referenceNo}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{po.supplier.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {po.items.map((i) => `${i.product.name} (${i.quantity} ${i.product.unit.abbreviation})`).join(', ')}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(po.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={po.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(po.orderedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {po.status === 'PENDING' ? (
                        <button
                          onClick={() => handleReceive(po.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Receive Stock
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {po.receivedAt ? `Received ${new Date(po.receivedAt).toLocaleDateString()}` : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create Purchase Order</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Supplier *</label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional PO notes"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 uppercase">Items</span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    + Add Line
                  </button>
                </div>
                <div className="space-y-2">
                  {lines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <select
                        value={line.productId}
                        onChange={(e) => {
                          const p = products.find((x) => x.id === e.target.value);
                          updateLine(idx, { productId: e.target.value, unitCost: p?.costPrice || 0 });
                        }}
                        className="col-span-6 px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        required
                        value={line.quantity}
                        onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                        className="col-span-2 px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                        placeholder="Qty"
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={line.unitCost}
                        onChange={(e) => updateLine(idx, { unitCost: Number(e.target.value) })}
                        className="col-span-3 px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                        placeholder="Cost"
                      />
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        disabled={lines.length === 1}
                        className="col-span-1 p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={receiveNow}
                  onChange={(e) => setReceiveNow(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Receive stock immediately upon creation
              </label>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div className="text-sm font-bold text-[#17263B] tabular-nums">
                  Total: {formatMoney(totalPreview)}
                </div>
                <div className="flex gap-2">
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
                    Create Purchase
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
