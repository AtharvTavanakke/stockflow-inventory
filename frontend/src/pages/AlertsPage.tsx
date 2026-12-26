import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ShoppingBag, ArrowUpRight } from 'lucide-react';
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
  const navigate = useNavigate();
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
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-[#17263B] tracking-tight">
            Low-Stock Alerts
          </h1>
          <p className="text-sm text-[#697586]">
            Products at or below their configured reorder threshold — click any row for its trend graph
          </p>
        </div>
        <Link
          to="/purchases"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#101C2C] text-white text-sm font-semibold hover:bg-[#17263B] border border-[#C6A56B]/40"
        >
          <ShoppingBag className="w-4 h-4 text-[#C6A56B]" />
          Create Restock PO
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/products?status=LOW"
          className="bg-white p-4 rounded-[12px] border border-[#E5E1D8] hover:border-[#C6A56B] transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#697586]">Total Alerts</div>
            <div className="text-2xl font-bold text-[#17263B] mt-1 tabular-nums">{summary.totalAlerts}</div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#C6A56B]" />
        </Link>
        <Link
          to="/products?status=OUT"
          className="bg-[#D9534F]/8 p-4 rounded-[12px] border border-[#D9534F]/30 hover:border-[#D9534F] transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B83B37]">Out of Stock</div>
            <div className="text-2xl font-bold text-[#B83B37] mt-1 tabular-nums">{summary.outOfStockCount}</div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#B83B37]" />
        </Link>
        <Link
          to="/products?status=LOW"
          className="bg-[#D99A35]/10 p-4 rounded-[12px] border border-[#D99A35]/30 hover:border-[#D99A35] transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A87219]">Low Stock</div>
            <div className="text-2xl font-bold text-[#A87219] mt-1 tabular-nums">{summary.lowStockCount}</div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#A87219]" />
        </Link>
      </div>

      <div className="bg-white rounded-[12px] border border-[#E5E1D8] shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#697586]">Checking stock thresholds...</div>
        ) : alerts.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#697586]">
            <AlertTriangle className="w-8 h-8 text-[#23866B] mx-auto mb-2" />
            All active products are well-stocked!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F2] text-[#697586] text-[11px] uppercase tracking-wider border-b border-[#E5E1D8]">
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
              <tbody className="divide-y divide-[#E5E1D8]">
                {alerts.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => navigate(`/products/${a.id}`)}
                    className="hover:bg-[#FAF8F2] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#17263B]">{a.sku}</td>
                    <td className="px-4 py-3 font-semibold text-[#17263B]">{a.name}</td>
                    <td className="px-4 py-3 text-[#697586]">{a.category}</td>
                    <td className="px-4 py-3 font-bold text-[#D9534F] tabular-nums">
                      {a.currentStock} {a.unit}
                    </td>
                    <td className="px-4 py-3 text-[#697586] tabular-nums">
                      {a.reorderLevel} {a.unit}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.severity} />
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#4776A8] tabular-nums">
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
