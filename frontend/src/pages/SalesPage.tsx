import React, { useEffect, useState } from 'react';
import { ShoppingCart, Plus, Trash2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';
import { useCurrency } from '../lib/currency';

interface Product {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  currentStock: number;
  active: boolean;
  unit: { abbreviation: string };
}

interface Sale {
  id: string;
  referenceNo: string;
  customerName: string | null;
  totalAmount: number;
  status: string;
  soldAt: string;
  user: { name: string };
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    product: { name: string; sku: string };
  }[];
}

export function SalesPage() {
  const { showToast } = useToast();
  const { formatMoney } = useCurrency();
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [selectedProdId, setSelectedProdId] = useState('');
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        apiFetch<{ products: Product[] }>('/products'),
        apiFetch<{ sales: Sale[] }>('/sales'),
      ]);
      const activeProds = pRes.products.filter((p) => p.active);
      setProducts(activeProds);
      setSales(sRes.sales);
      if (activeProds.length > 0 && !selectedProdId) {
        setSelectedProdId(activeProds[0].id);
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedProdId);
  const exceedsStock = selectedProduct ? qty > selectedProduct.currentStock : false;

  const addToCart = () => {
    if (!selectedProduct) return;
    if (qty <= 0) {
      showToast('Quantity must be at least 1', 'error');
      return;
    }
    const existing = cart.find((c) => c.product.id === selectedProduct.id);
    const totalRequested = (existing?.quantity || 0) + qty;
    if (totalRequested > selectedProduct.currentStock) {
      showToast(
        `Cannot add: only ${selectedProduct.currentStock} ${selectedProduct.unit.abbreviation} available`,
        'error'
      );
      return;
    }
    if (existing) {
      setCart(
        cart.map((c) =>
          c.product.id === selectedProduct.id ? { ...c, quantity: totalRequested } : c
        )
      );
    } else {
      setCart([...cart, { product: selectedProduct, quantity: qty }]);
    }
    setQty(1);
  };

  const completeSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Add at least one item to the cart', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/sales', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });
      showToast('Sale recorded & stock deducted!');
      setCart([]);
      setCustomerName('Walk-in Customer');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.product.unitPrice * c.quantity, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sales / Issue</h1>
        <p className="text-sm text-slate-500">Record customer sales with automatic stock validation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* New Sale Card */}
        <form
          onSubmit={completeSale}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-blue-600" />
            New Sale
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer Name</label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Product</label>
              <select
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (Stock: {p.currentStock} {p.unit.abbreviation}, {formatMoney(p.unitPrice)})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                />
              </div>
              <button
                type="button"
                onClick={addToCart}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {exceedsStock && selectedProduct && (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Requested quantity exceeds available stock ({selectedProduct.currentStock}{' '}
                {selectedProduct.unit.abbreviation}).
              </div>
            )}
          </div>

          {/* Cart */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 uppercase">Cart Items</div>
            {cart.length === 0 ? (
              <div className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-200 rounded-xl">
                Cart is empty
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                {cart.map((c) => (
                  <div key={c.product.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{c.product.name}</div>
                      <div className="text-xs text-slate-500">
                        {c.quantity} × {formatMoney(c.product.unitPrice)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums">
                        {formatMoney(c.quantity * c.product.unitPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCart(cart.filter((x) => x.product.id !== c.product.id))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500">Total Amount</div>
              <div className="text-xl font-bold text-[#17263B] tabular-nums">{formatMoney(cartTotal)}</div>
            </div>
            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="px-5 py-2.5 rounded-[10px] bg-[#101C2C] text-white text-sm font-semibold hover:bg-[#17263B] border border-[#C6A56B]/40 disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Complete Sale'}
            </button>
          </div>
        </form>

        {/* Recent Sales History */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Sales</h2>
          </div>
          {sales.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No sales recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{s.referenceNo}</td>
                      <td className="px-4 py-3 text-slate-900">{s.customerName || 'Walk-in'}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {s.items.map((i) => `${i.product.name} (×${i.quantity})`).join(', ')}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(s.totalAmount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(s.soldAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
