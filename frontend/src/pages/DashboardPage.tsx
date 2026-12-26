import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  DollarSign,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../lib/auth';

interface DashboardData {
  kpis: {
    totalProducts: number;
    totalStockValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    todaySalesTotal: number;
    todaySalesCount: number;
  };
  stockByCategory: { category: string; value: number; units: number }[];
  salesTrend: { date: string; total: number }[];
  recentMovements: {
    id: string;
    type: string;
    quantity: number;
    balanceAfter: number;
    reason: string;
    createdAt: string;
    product: { sku: string; name: string; unit: { abbreviation: string } };
    user: { name: string };
  }[];
}

export function DashboardPage() {
  const { hasRole } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<DashboardData>('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
        {error || 'Failed to load dashboard'}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Active Products',
      value: data.kpis.totalProducts,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Stock Value',
      value: `$${data.kpis.totalStockValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Low Stock Items',
      value: data.kpis.lowStockCount,
      icon: AlertTriangle,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Out of Stock',
      value: data.kpis.outOfStockCount,
      icon: XCircle,
      color: 'bg-rose-50 text-rose-600',
    },
    {
      label: "Today's Sales",
      value: `$${data.kpis.todaySalesTotal.toFixed(2)}`,
      sub: `${data.kpis.todaySalesCount} order(s)`,
      icon: TrendingUp,
      color: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Real-time inventory health & sales overview</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasRole('ADMIN', 'STOREKEEPER', 'CASHIER') && (
            <Link
              to="/sales"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <ShoppingCart className="w-4 h-4" />
              Record Sale
            </Link>
          )}
          <Link
            to="/ai"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            Ask AI Helper
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{k.label}</span>
                <div className={`p-2 rounded-xl ${k.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{k.value}</div>
              {k.sub && <div className="text-xs text-slate-500 mt-0.5">{k.sub}</div>}
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Stock Value by Category ($)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.stockByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            7-Day Sales Trend ($)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#4f46e5"
                  fill="#e0e7ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Stock Movements</h2>
          {hasRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF') && (
            <Link to="/movements" className="text-sm font-medium text-blue-600 hover:underline">
              View all
            </Link>
          )}
        </div>
        {data.recentMovements.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No stock movements yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Balance</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {m.product.name}{' '}
                      <span className="text-xs text-slate-500">({m.product.sku})</span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={m.type} />
                    </td>
                    <td
                      className={`px-5 py-3 font-semibold ${
                        m.quantity >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {m.product.unit.abbreviation}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{m.balanceAfter}</td>
                    <td className="px-5 py-3 text-slate-600 max-w-xs truncate">{m.reason}</td>
                    <td className="px-5 py-3 text-slate-600">{m.user.name}</td>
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
