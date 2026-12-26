import { useEffect, useState } from 'react';
import { Download, FileText, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { exportToCsv, exportToPdf } from '../lib/export';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface ReportRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  costPrice: number;
  reorderLevel: number;
  openingStock: number;
  currentStock: number;
  ledgerBalance: number;
  reconciled: boolean;
  stockValue: number;
  status: string;
}

interface ReportSummary {
  totalSkus: number;
  totalUnits: number;
  totalStockValue: number;
  totalCostValue: number;
  allReconciled: boolean;
}

interface Category {
  id: string;
  name: string;
}

export function ReportsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryId) params.set('categoryId', categoryId);
      if (status) params.set('status', status);

      const [repRes, catRes] = await Promise.all([
        apiFetch<{ rows: ReportRow[]; summary: ReportSummary }>(
          `/reports/inventory?${params.toString()}`
        ),
        apiFetch<{ categories: Category[] }>('/categories'),
      ]);
      setRows(repRes.rows);
      setSummary(repRes.summary);
      setCategories(catRes.categories);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [categoryId, status]);

  const handleCsv = () => {
    const headers = [
      'SKU',
      'Product',
      'Category',
      'Unit',
      'Current Stock',
      'Ledger Balance',
      'Reconciled',
      'Unit Price ($)',
      'Stock Value ($)',
      'Status',
    ];
    const data = rows.map((r) => [
      r.sku,
      r.name,
      r.category,
      r.unit,
      r.currentStock,
      r.ledgerBalance,
      r.reconciled ? 'Yes' : 'No',
      r.unitPrice.toFixed(2),
      r.stockValue.toFixed(2),
      r.status,
    ]);
    exportToCsv(`stockflow-inventory-${new Date().toISOString().slice(0, 10)}.csv`, headers, data);
    showToast('CSV exported');
  };

  const handlePdf = () => {
    const headers = ['SKU', 'Product', 'Category', 'Stock', 'Ledger', 'Price', 'Value', 'Status'];
    const data = rows.map((r) => [
      r.sku,
      r.name,
      r.category,
      `${r.currentStock} ${r.unit}`,
      r.ledgerBalance,
      `$${r.unitPrice.toFixed(2)}`,
      `$${r.stockValue.toFixed(2)}`,
      r.status,
    ]);
    exportToPdf(
      `stockflow-inventory-${new Date().toISOString().slice(0, 10)}.pdf`,
      'StockFlow Inventory Valuation & Reconciliation Report',
      `Generated ${new Date().toLocaleString()} | Total Value: $${summary?.totalStockValue.toFixed(2) || '0.00'}`,
      headers,
      data
    );
    showToast('PDF exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Reports</h1>
          <p className="text-sm text-slate-500">
            Stock on hand, valuation, and ledger reconciliation
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={handlePdf}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <div className="text-xs text-slate-500">Total SKUs</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{summary.totalSkus}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <div className="text-xs text-slate-500">Total Units on Hand</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{summary.totalUnits}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <div className="text-xs text-slate-500">Retail Stock Value</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              ${summary.totalStockValue.toFixed(2)}
            </div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <div className="text-xs text-slate-500">Ledger Reconciliation</div>
            <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
              <ShieldCheck className="w-5 h-5" />
              {summary.allReconciled ? '100% Matched' : 'Mismatch Found'}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="OK">OK</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Generating report...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Current Stock</th>
                  <th className="px-4 py-3">Ledger Sum</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Stock Value</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{r.sku}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                    <td className="px-4 py-3 text-slate-600">{r.category}</td>
                    <td className="px-4 py-3 font-semibold">
                      {r.currentStock} {r.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.ledgerBalance} {r.reconciled ? '✓' : '⚠'}
                    </td>
                    <td className="px-4 py-3">${r.unitPrice.toFixed(2)}</td>
                    <td className="px-4 py-3 font-semibold">${r.stockValue.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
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
