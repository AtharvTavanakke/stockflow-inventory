import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  DollarSign,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ShoppingCart,
  Sparkles,
  ArrowUpRight,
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
import { useCurrency } from '../lib/currency';

interface DashboardData {
  kpis: {
    totalProducts: number;
    totalStockValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    todaySalesTotal: number;
    todaySalesCount: number;
  };
  stockByCategory: { categoryId: string; category: string; value: number; units: number }[];
  salesTrend: { date: string; total: number }[];
  recentMovements: {
    id: string;
    productId: string;
    type: string;
    quantity: number;
    balanceAfter: number;
    reason: string;
    createdAt: string;
    product: { id: string; sku: string; name: string; unit: { abbreviation: string } };
    user: { name: string };
  }[];
}

export function DashboardPage() {
  const { hasRole } = useAuth();
  const { formatMoney, convertAmount, currency } = useCurrency();
  const navigate = useNavigate();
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
        <div className="h-8 w-56 bg-[#EEEAE0] rounded-lg" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 bg-[#EEEAE0] rounded-[12px]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-[12px] bg-[#D9534F]/10 border border-[#D9534F]/30 text-[#B83B37]">
        {error || 'Failed to load dashboard'}
      </div>
    );
  }

  const canViewReports = hasRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF');
  const canRecordSale = hasRole('ADMIN', 'STOREKEEPER', 'CASHIER');

  const kpis = [
    {
      label: 'Active Products',
      value: data.kpis.totalProducts,
      to: '/products',
      hint: 'View full catalogue',
      icon: Package,
      accent: 'border-t-[#17263B]',
      iconBg: 'bg-[#17263B]/8 text-[#17263B]',
    },
    {
      label: 'Total Stock Value',
      value: formatMoney(data.kpis.totalStockValue),
      to: canViewReports ? '/reports' : '/products',
      hint: canViewReports ? 'Open valuation report' : 'View products',
      icon: DollarSign,
      accent: 'border-t-[#C6A56B]',
      iconBg: 'bg-[#C6A56B]/15 text-[#8A6D38]',
    },
    {
      label: 'Low Stock Items',
      value: data.kpis.lowStockCount,
      to: '/products?status=LOW',
      hint: 'Inspect low-stock SKUs',
      icon: AlertTriangle,
      accent: 'border-t-[#D99A35]',
      iconBg: 'bg-[#D99A35]/12 text-[#A87219]',
    },
    {
      label: 'Out of Stock',
      value: data.kpis.outOfStockCount,
      to: '/products?status=OUT',
      hint: 'Show out-of-stock SKUs',
      icon: XCircle,
      accent: 'border-t-[#D9534F]',
      iconBg: 'bg-[#D9534F]/12 text-[#B83B37]',
    },
    {
      label: "Today's Sales",
      value: formatMoney(data.kpis.todaySalesTotal),
      sub: `${data.kpis.todaySalesCount} order(s)`,
      to: canRecordSale ? '/sales' : '/products',
      hint: canRecordSale ? 'Open Sales / POS' : 'View catalogue',
      icon: TrendingUp,
      accent: 'border-t-[#23866B]',
      iconBg: 'bg-[#23866B]/12 text-[#23866B]',
    },
  ];

  const categoryChartData = data.stockByCategory.map((c) => ({
    ...c,
    displayValue: Number(convertAmount(c.value).toFixed(2)),
  }));

  const salesChartData = data.salesTrend.map((s) => ({
    ...s,
    displayTotal: Number(convertAmount(s.total).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-[#17263B] tracking-tight">
            Executive Dashboard
          </h1>
          <p className="text-sm text-[#697586]">
            Click any metric, category bar, or movement row to drill down
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canRecordSale && (
            <Link
              to="/sales"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#101C2C] text-white text-sm font-semibold hover:bg-[#17263B] border border-[#C6A56B]/40 transition-colors"
            >
              <ShoppingCart className="w-4 h-4 text-[#C6A56B]" />
              Record Sale
            </Link>
          )}
          <Link
            to="/ai"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-white border border-[#E5E1D8] text-[#17263B] text-sm font-semibold hover:border-[#C6A56B] transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#C6A56B]" />
            Ask AI Helper
          </Link>
        </div>
      </div>

      {/* Clickable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link
              key={k.label}
              to={k.to}
              className={`group bg-white rounded-[12px] border border-[#E5E1D8] border-t-2 ${k.accent} p-4 shadow-xs hover:shadow-md hover:border-[#C6A56B] transition-all block`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#697586]">
                  {k.label}
                </span>
                <div className={`p-2 rounded-[8px] ${k.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#17263B] tabular-nums">
                {k.value}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#697586] group-hover:text-[#17263B]">
                <span>{k.sub || k.hint}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C6A56B] opacity-70 group-hover:opacity-100" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-bold text-[#17263B]">
              Stock Value by Category ({currency.code})
            </h2>
            <span className="text-xs text-[#697586]">Click bar to filter</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#697586' }} />
                <YAxis tick={{ fontSize: 12, fill: '#697586' }} />
                <Tooltip
                  formatter={(value: number) => [`${currency.symbol}${value.toLocaleString()}`, 'Value']}
                  contentStyle={{ borderRadius: '10px', borderColor: '#E5E1D8' }}
                />
                <Bar
                  dataKey="displayValue"
                  fill="#17263B"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.categoryId) {
                      navigate(`/products?categoryId=${entry.categoryId}`);
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-bold text-[#17263B]">
              7-Day Sales Trend ({currency.code})
            </h2>
            {canRecordSale && (
              <Link to="/sales" className="text-xs font-semibold text-[#4776A8] hover:underline">
                View sales
              </Link>
            )}
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#697586' }} />
                <YAxis tick={{ fontSize: 12, fill: '#697586' }} />
                <Tooltip
                  formatter={(value: number) => [`${currency.symbol}${value.toLocaleString()}`, 'Sales']}
                  contentStyle={{ borderRadius: '10px', borderColor: '#E5E1D8' }}
                />
                <Area
                  type="monotone"
                  dataKey="displayTotal"
                  stroke="#C6A56B"
                  fill="#C6A56B"
                  fillOpacity={0.22}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E1D8] flex items-center justify-between bg-[#FAF8F2]">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#17263B]">
              Recent Stock Movements
            </h2>
            <p className="text-xs text-[#697586]">Click any product row to view its individual trend graph</p>
          </div>
          {canViewReports && (
            <Link to="/movements" className="text-xs font-semibold text-[#17263B] hover:text-[#C6A56B]">
              View full ledger →
            </Link>
          )}
        </div>
        {data.recentMovements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#697586]">No stock movements yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F2] text-[#697586] text-[11px] uppercase tracking-wider border-b border-[#E5E1D8]">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Balance</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {data.recentMovements.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => navigate(`/products/${m.product.id}`)}
                    className="hover:bg-[#FAF8F2] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-[#17263B]">
                      {m.product.name}{' '}
                      <span className="text-xs text-[#697586]">({m.product.sku})</span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={m.type} />
                    </td>
                    <td
                      className={`px-5 py-3 font-semibold tabular-nums ${
                        m.quantity >= 0 ? 'text-[#23866B]' : 'text-[#D9534F]'
                      }`}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {m.product.unit.abbreviation}
                    </td>
                    <td className="px-5 py-3 text-[#17263B] tabular-nums">{m.balanceAfter}</td>
                    <td className="px-5 py-3 text-[#697586] max-w-xs truncate">{m.reason}</td>
                    <td className="px-5 py-3 text-[#697586]">{m.user.name}</td>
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
