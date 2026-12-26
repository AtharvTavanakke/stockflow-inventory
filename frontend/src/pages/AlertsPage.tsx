import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ShoppingBag } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';

interface AlertItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  reorderLevel: number;
  severity: 'OUT_OF_STOCK' | 'LOW_STOCK';
  suggestedReorderQty: number;
}

export function AlertsPage() {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [summary, setSummary] = useState({ outOfStockCount: 0, lowStockCount: 0, totalAlerts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ alerts: AlertItem[]; summary: typeof summary }>('/alerts')
      .then((res) => {
        setAlerts(res.alerts);
        setSummary(res.summary);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Low-Stock Alerts</h1>
          <p className="text-sm text-slate-500">
            Products at or below their configured reorder threshold
          </p>
        </div>
        <Link
          to="/purchases"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
        >
          <ShoppingBag className="w-4 h-4" />
          Create Restock PO
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="text-xs text-slate-500">Total Alerts</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary.totalAlerts}</div>
        </div>
        <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200">
          <div className="text-xs text-rose-700 font-medium">Out of Stock</div>
          <div className="text-2xl font-bold text-rose-800 mt-1">{summary.outOfStockCount}</div>
        </div>
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200">
          <div className="text-xs text-amber-700 font-medium">Low Stock</div>
          <div className="text-2xl font-bold text-amber-800 mt-1">{summary.lowStockCount}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Checking stock thresholds...</div>
        ) : alerts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <AlertTriangle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            All active products are well-stocked!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Current Stock</th>
                  <th className="px-4 py-3">Reorder Level</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Suggested Reorder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{a.sku}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{a.name}</td>
                    <td className="px-4 py-3 text-slate-600">{a.category}</td>
                    <td className="px-4 py-3 font-bold text-rose-600">
                      {a.currentStock} {a.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {a.reorderLevel} {a.unit}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.severity} />
                    </td>
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      +{a.suggestedReorderQty} {a.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
