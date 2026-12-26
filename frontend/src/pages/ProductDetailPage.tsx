import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  DollarSign,
  TrendingUp,
  ShoppingBag,
  ShoppingCart,
  ArrowLeftRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useCurrency } from '../lib/currency';
import { useAuth } from '../lib/auth';
import { StatusBadge } from '../components/StatusBadge';

interface ProductAnalytics {
  product: {
    id: string;
    sku: string;
    barcode: string | null;
    name: string;
    unitPrice: number;
    costPrice: number;
    reorderLevel: number;
    openingStock: number;
    currentStock: number;
    active: boolean;
    category: { id: string; name: string };
    unit: { name: string; abbreviation: string };
  };
  stats: {
    totalSold: number;
    totalPurchased: number;
    stockValue: number;
    movementCount: number;
  };
  stockTrend: {
    date: string;
    label: string;
    balance: number;
    change: number;
    type: string;
  }[];
  movements: {
    id: string;
    type: string;
    quantity: number;
    balanceAfter: number;
    reason: string;
    createdAt: string;
    user: { name: string; role: string };
  }[];
}

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { formatMoney } = useCurrency();
  const { hasRole } = useAuth();
  const [data, setData] = useState<ProductAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<ProductAnalytics>(`/products/${id}/analytics`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-6 w-36 bg-[#EEEAE0] rounded" />
        <div className="h-64 bg-[#EEEAE0] rounded-[12px]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#17263B] hover:text-[#C6A56B]">
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </Link>
        <div className="p-4 rounded-[12px] bg-[#D9534F]/10 border border-[#D9534F]/30 text-[#B83B37]">
          {error || 'Product not found'}
        </div>
      </div>
    );
  }

  const { product, stats, stockTrend, movements } = data;
  const status = !product.active
    ? 'INACTIVE'
    : product.currentStock === 0
    ? 'OUT_OF_STOCK'
    : product.currentStock <= product.reorderLevel
    ? 'LOW_STOCK'
    : 'OK';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#697586] hover:text-[#17263B] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-[#17263B] tracking-tight">
              {product.name}
            </h1>
            <StatusBadge status={status} />
          </div>
          <p className="text-sm text-[#697586] mt-0.5">
            SKU: <span className="font-mono font-semibold text-[#17263B]">{product.sku}</span>
            {' · '}Category: {product.category.name}
            {' · '}Unit Price: <span className="font-semibold text-[#17263B] tabular-nums">{formatMoney(product.unitPrice)}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasRole('ADMIN', 'STOREKEEPER', 'CASHIER') && (
            <Link
              to="/sales"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#101C2C] text-white text-xs font-semibold hover:bg-[#17263B]"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#C6A56B]" />
              Record Sale
            </Link>
          )}
          {hasRole('ADMIN', 'PURCHASE_STAFF', 'STOREKEEPER') && (
            <Link
              to="/purchases"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white border border-[#E5E1D8] text-[#17263B] text-xs font-semibold hover:border-[#C6A56B]"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C6A56B]" />
              Restock PO
            </Link>
          )}
          {hasRole('ADMIN', 'STOREKEEPER') && (
            <Link
              to="/movements"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white border border-[#E5E1D8] text-[#17263B] text-xs font-semibold hover:border-[#C6A56B]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#C6A56B]" />
              Adjust Stock
            </Link>
          )}
        </div>
      </div>

      {/* Product KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-t-2 border-t-[#17263B] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#697586]">
            <span>On Hand</span>
            <Package className="w-4 h-4 text-[#17263B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#17263B] tabular-nums">
            {product.currentStock} {product.unit.abbreviation}
          </div>
          <div className="text-xs text-[#697586] mt-0.5">
            Reorder threshold: {product.reorderLevel} {product.unit.abbreviation}
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-t-2 border-t-[#C6A56B] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#697586]">
            <span>Stock Valuation</span>
            <DollarSign className="w-4 h-4 text-[#C6A56B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#17263B] tabular-nums">
            {formatMoney(stats.stockValue)}
          </div>
          <div className="text-xs text-[#697586] mt-0.5">
            Cost: {formatMoney(product.costPrice)} / {product.unit.abbreviation}
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-t-2 border-t-[#23866B] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#697586]">
            <span>Total Purchased</span>
            <ShoppingBag className="w-4 h-4 text-[#23866B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#23866B] tabular-nums">
            +{stats.totalPurchased} {product.unit.abbreviation}
          </div>
          <div className="text-xs text-[#697586] mt-0.5">
            Opening: {product.openingStock} {product.unit.abbreviation}
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-t-2 border-t-[#4776A8] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#697586]">
            <span>Total Sold</span>
            <TrendingUp className="w-4 h-4 text-[#4776A8]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#17263B] tabular-nums">
            {stats.totalSold} {product.unit.abbreviation}
          </div>
          <div className="text-xs text-[#697586] mt-0.5">
            {stats.movementCount} total ledger entries
          </div>
        </div>
      </div>

      {/* Individual Stock Trend Graph */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#17263B]">
              Individual Stock Level Trend
            </h2>
            <p className="text-xs text-[#697586]">
              Running inventory balance across every movement vs. reorder threshold ({product.reorderLevel} {product.unit.abbreviation})
            </p>
          </div>
        </div>
        {stockTrend.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-sm text-[#697586]">
            No stock movements recorded for this product yet.
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stockTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#697586' }} />
                <YAxis tick={{ fontSize: 12, fill: '#697586' }} />
                <Tooltip
                  formatter={(value: number) => [`${value} ${product.unit.abbreviation}`, 'Balance']}
                  contentStyle={{ borderRadius: '10px', borderColor: '#E5E1D8' }}
                />
                <ReferenceLine
                  y={product.reorderLevel}
                  stroke="#D99A35"
                  strokeDasharray="4 4"
                  label={{
                    value: `Reorder (${product.reorderLevel})`,
                    position: 'insideTopRight',
                    fill: '#A87219',
                    fontSize: 11,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#17263B"
                  fill="#C6A56B"
                  fillOpacity={0.28}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Product Movement Ledger */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E1D8] bg-[#FAF8F2]">
          <h2 className="font-heading text-lg font-bold text-[#17263B]">
            Product Movement History
          </h2>
        </div>
        {movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#697586]">No movements yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F2] text-[#697586] text-[11px] uppercase tracking-wider border-b border-[#E5E1D8]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Qty Change</th>
                  <th className="px-4 py-3">Balance After</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F2]">
                    <td className="px-4 py-3 text-xs text-[#697586] whitespace-nowrap">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.type} />
                    </td>
                    <td
                      className={`px-4 py-3 font-semibold tabular-nums ${
                        m.quantity >= 0 ? 'text-[#23866B]' : 'text-[#D9534F]'
                      }`}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {product.unit.abbreviation}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#17263B] tabular-nums">
                      {m.balanceAfter} {product.unit.abbreviation}
                    </td>
                    <td className="px-4 py-3 text-[#697586]">{m.reason}</td>
                    <td className="px-4 py-3 text-xs text-[#697586]">{m.user.name}</td>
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
