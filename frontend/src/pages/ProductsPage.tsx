import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Pencil, Power, TrendingUp } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCurrency } from '../lib/currency';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Category {
  id: string;
  name: string;
}

interface Unit {
  id: string;
  name: string;
  abbreviation: string;
}

interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  categoryId: string;
  unitId: string;
  unitPrice: number;
  costPrice: number;
  reorderLevel: number;
  openingStock: number;
  currentStock: number;
  active: boolean;
  category: Category;
  unit: Unit;
}

export function ProductsPage() {
  const { hasRole } = useAuth();
  const { formatMoney } = useCurrency();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canEdit = hasRole('ADMIN', 'STOREKEEPER');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const categoryFilter = searchParams.get('categoryId') || '';
  const statusFilter = searchParams.get('status') || '';

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Product | null>(null);

  const [form, setForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    categoryId: '',
    unitId: '',
    unitPrice: '0',
    costPrice: '0',
    reorderLevel: '10',
    openingStock: '0',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryFilter) params.set('categoryId', categoryFilter);
      if (statusFilter) params.set('status', statusFilter);

      const [prodRes, catRes, unitRes] = await Promise.all([
        apiFetch<{ products: Product[] }>(`/products?${params.toString()}`),
        apiFetch<{ categories: Category[] }>('/categories'),
        apiFetch<{ units: Unit[] }>('/units'),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setUnits(unitRes.units);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      sku: '',
      barcode: '',
      name: '',
      categoryId: categories[0]?.id || '',
      unitId: units[0]?.id || '',
      unitPrice: '0',
      costPrice: '0',
      reorderLevel: '10',
      openingStock: '0',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      barcode: p.barcode || '',
      name: p.name,
      categoryId: p.categoryId,
      unitId: p.unitId,
      unitPrice: String(p.unitPrice),
      costPrice: String(p.costPrice),
      reorderLevel: String(p.reorderLevel),
      openingStock: String(p.openingStock),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        sku: form.sku,
        barcode: form.barcode || null,
        name: form.name,
        categoryId: form.categoryId,
        unitId: form.unitId,
        unitPrice: Number(form.unitPrice),
        costPrice: Number(form.costPrice),
        reorderLevel: Number(form.reorderLevel),
        ...(editing ? {} : { openingStock: Number(form.openingStock) }),
      };

      if (editing) {
        await apiFetch(`/products/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleToggle = async () => {
    if (!toggleTarget) return;
    try {
      await apiFetch(`/products/${toggleTarget.id}/toggle`, { method: 'PATCH' });
      showToast(toggleTarget.active ? 'Product deactivated' : 'Product reactivated');
      setToggleTarget(null);
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const getStockStatus = (p: Product) => {
    if (!p.active) return 'INACTIVE';
    if (p.currentStock === 0) return 'OUT_OF_STOCK';
    if (p.currentStock <= p.reorderLevel) return 'LOW_STOCK';
    return 'OK';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-[#17263B] tracking-tight">
            Products Catalogue
          </h1>
          <p className="text-sm text-[#697586]">
            Click any product to open its individual stock trend graph & movement history
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#101C2C] text-white text-sm font-semibold hover:bg-[#17263B] border border-[#C6A56B]/40"
          >
            <Plus className="w-4 h-4 text-[#C6A56B]" />
            Add Product
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-[12px] border border-[#E5E1D8]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search SKU, name, barcode..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm focus:outline-none focus:border-[#C6A56B]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => updateFilter('categoryId', e.target.value)}
          className="px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm bg-white focus:outline-none focus:border-[#C6A56B]"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => updateFilter('status', e.target.value)}
          className="px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm bg-white focus:outline-none focus:border-[#C6A56B]"
        >
          <option value="">All Statuses</option>
          <option value="OK">Healthy Stock</option>
          <option value="LOW">Low Stock</option>
          <option value="OUT">Out of Stock</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#697586]">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#697586]">
            No products match your filters.{' '}
            {(search || categoryFilter || statusFilter) && (
              <button
                onClick={() => setSearchParams({})}
                className="text-[#4776A8] font-semibold hover:underline ml-1"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F2] text-[#697586] text-[11px] uppercase tracking-wider border-b border-[#E5E1D8]">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Reorder</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/products/${p.id}`)}
                    className="hover:bg-[#FAF8F2] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#17263B]">{p.sku}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#17263B]">{p.name}</div>
                      {p.barcode && <div className="text-xs text-[#98A2B3]">#{p.barcode}</div>}
                    </td>
                    <td className="px-4 py-3 text-[#697586]">{p.category.name}</td>
                    <td className="px-4 py-3 font-medium tabular-nums">{formatMoney(p.unitPrice)}</td>
                    <td className="px-4 py-3 font-semibold text-[#17263B] tabular-nums">
                      {p.currentStock} {p.unit.abbreviation}
                    </td>
                    <td className="px-4 py-3 text-[#697586] tabular-nums">{p.reorderLevel}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={getStockStatus(p)} />
                    </td>
                    <td
                      className="px-4 py-3 text-right space-x-1 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        to={`/products/${p.id}`}
                        className="inline-flex p-1.5 rounded-lg text-[#4776A8] hover:bg-[#FAF8F2]"
                        title="View trend graph"
                      >
                        <TrendingUp className="w-4 h-4" />
                      </Link>
                      {canEdit && (
                        <>
                          <button
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg text-[#697586] hover:bg-[#FAF8F2] hover:text-[#17263B]"
                            title="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setToggleTarget(p)}
                            className="p-1.5 rounded-lg text-[#697586] hover:bg-[#FAF8F2] hover:text-[#17263B]"
                            title={p.active ? 'Deactivate' : 'Activate'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101C2C]/60 p-4">
          <div className="bg-white rounded-[14px] shadow-2xl border border-[#E5E1D8] max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-heading text-lg font-bold text-[#17263B] mb-4">
              {editing ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                    placeholder="GRO-105"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Barcode</label>
                  <input
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#697586] mb-1">Product Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Category *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Unit *</label>
                  <select
                    required
                    value={form.unitId}
                    onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm bg-white"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.abbreviation})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Unit Price (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Cost Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#697586] mb-1">Reorder Level *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.reorderLevel}
                    onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                  />
                </div>
                {!editing && (
                  <div>
                    <label className="block text-xs font-medium text-[#697586] mb-1">Opening Stock *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.openingStock}
                      onChange={(e) => setForm({ ...form, openingStock: e.target.value })}
                      className="w-full px-3 py-2 rounded-[8px] border border-[#E5E1D8] text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-[8px] border border-[#E5E1D8] text-sm font-medium text-[#697586]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[8px] bg-[#101C2C] text-white text-sm font-semibold hover:bg-[#17263B]"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.active ? 'Deactivate Product?' : 'Reactivate Product?'}
        message={`Are you sure you want to ${toggleTarget?.active ? 'deactivate' : 'reactivate'} "${toggleTarget?.name}"?`}
        confirmLabel={toggleTarget?.active ? 'Deactivate' : 'Reactivate'}
        onConfirm={handleToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
