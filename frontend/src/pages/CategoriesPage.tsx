import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Category {
  id: string;
  name: string;
  description: string | null;
  _count: { products: number };
}

interface Unit {
  id: string;
  name: string;
  abbreviation: string;
  _count: { products: number };
}

export function CategoriesPage() {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const isAdmin = hasRole('ADMIN');

  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitAbbr, setUnitAbbr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'cat' | 'unit'; id: string; name: string } | null>(null);

  const load = async () => {
    try {
      const [c, u] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/categories'),
        apiFetch<{ units: Unit[] }>('/units'),
      ]);
      setCategories(c.categories);
      setUnits(u.units);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, description: catDesc }),
      });
      setCatName('');
      setCatDesc('');
      showToast('Category added');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const addUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/units', {
        method: 'POST',
        body: JSON.stringify({ name: unitName, abbreviation: unitAbbr }),
      });
      setUnitName('');
      setUnitAbbr('');
      showToast('Unit added');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const path = deleteTarget.kind === 'cat' ? `/categories/${deleteTarget.id}` : `/units/${deleteTarget.id}`;
      await apiFetch(path, { method: 'DELETE' });
      showToast('Deleted successfully');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categories & Units</h1>
        <p className="text-sm text-slate-500">Organize product groups and measurement units</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Product Categories</h2>
          <form onSubmit={addCategory} className="flex flex-col sm:flex-row gap-2">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Description (optional)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c._count.products} product(s) {c.description ? `• ${c.description}` : ''}
                  </div>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setDeleteTarget({ kind: 'cat', id: c.id, name: c.name })}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Units */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Units of Measure</h2>
          <form onSubmit={addUnit} className="flex flex-col sm:flex-row gap-2">
            <input
              required
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="Unit name (e.g. Packets)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              value={unitAbbr}
              onChange={(e) => setUnitAbbr(e.target.value)}
              placeholder="Abbr (e.g. pkt)"
              className="w-full sm:w-28 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {units.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium text-slate-900">
                    {u.name} <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded">{u.abbreviation}</span>
                  </div>
                  <div className="text-xs text-slate-500">{u._count.products} product(s)</div>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setDeleteTarget({ kind: 'unit', id: u.id, name: u.name })}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete unit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        message={`Delete "${deleteTarget?.name}"? This only succeeds if no products are assigned to it.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
