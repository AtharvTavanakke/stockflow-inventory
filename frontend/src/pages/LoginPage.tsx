import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boxes, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@stockflow.demo', role: 'Full Access' },
  { label: 'Storekeeper', email: 'storekeeper@stockflow.demo', role: 'Stock & Receiving' },
  { label: 'Purchase Staff', email: 'purchase@stockflow.demo', role: 'Suppliers & POs' },
  { label: 'Cashier', email: 'cashier@stockflow.demo', role: 'Sales & Stock Check' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@stockflow.demo');
  const [password, setPassword] = useState('DemoUser@2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError((err as Error).message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#101C2C] p-4">
      <div className="w-full max-w-md bg-[#FAF8F2] rounded-[14px] shadow-2xl border border-[#C6A56B]/40 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="p-3 rounded-[12px] bg-[#101C2C] border border-[#C6A56B]/50 text-[#C6A56B] mb-3 shadow-md">
            <Boxes className="w-7 h-7" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-[#17263B] tracking-tight">
            StockFlow
          </h1>
          <p className="text-xs uppercase tracking-[0.14em] text-[#697586] mt-1">
            Executive Inventory & POS Command Center
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[10px] bg-[#D9534F]/10 border border-[#D9534F]/30 text-[#B83B37] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#697586] mb-1.5">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] bg-white border border-[#E5E1D8] text-sm text-[#17263B] focus:outline-none focus:border-[#C6A56B]"
              placeholder="you@stockflow.demo"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[#697586] mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] bg-white border border-[#E5E1D8] text-sm text-[#17263B] focus:outline-none focus:border-[#C6A56B]"
              placeholder="Enter password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[10px] bg-[#101C2C] text-white font-semibold text-sm hover:bg-[#17263B] border border-[#C6A56B]/40 disabled:opacity-60 transition-colors"
          >
            <LogIn className="w-4 h-4 text-[#C6A56B]" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E1D8]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#697586] uppercase tracking-[0.1em] mb-3">
            <ShieldCheck className="w-4 h-4 text-[#C6A56B]" />
            Demo Role Quick-Fill
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('DemoUser@2026');
                  setError('');
                }}
                className="text-left p-2.5 rounded-[10px] bg-white border border-[#E5E1D8] hover:border-[#C6A56B] hover:bg-[#FAF8F2] transition-colors"
              >
                <div className="text-xs font-semibold text-[#17263B]">{acc.label}</div>
                <div className="text-[11px] text-[#697586]">{acc.role}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
