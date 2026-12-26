import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ShoppingBag,
  ShoppingCart,
  ArrowLeftRight,
  AlertTriangle,
  FileBarChart2,
  Sparkles,
  Settings,
  LogOut,
  Menu,
  X,
  Boxes,
  Coins,
} from 'lucide-react';
import { useAuth, UserRole } from '../lib/auth';
import { CURRENCIES, useCurrency } from '../lib/currency';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF', 'CASHIER'] },
  { to: '/products', label: 'Products', icon: Package, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF', 'CASHIER'] },
  { to: '/categories', label: 'Categories & Units', icon: Tags, roles: ['ADMIN', 'STOREKEEPER'] },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['ADMIN', 'PURCHASE_STAFF', 'STOREKEEPER'] },
  { to: '/purchases', label: 'Purchases', icon: ShoppingBag, roles: ['ADMIN', 'PURCHASE_STAFF', 'STOREKEEPER'] },
  { to: '/sales', label: 'Sales / POS', icon: ShoppingCart, roles: ['ADMIN', 'STOREKEEPER', 'CASHIER'] },
  { to: '/movements', label: 'Movements & Adj.', icon: ArrowLeftRight, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'] },
  { to: '/alerts', label: 'Low-Stock Alerts', icon: AlertTriangle, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'] },
  { to: '/reports', label: 'Reports', icon: FileBarChart2, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'] },
  { to: '/ai', label: 'AI Helper', icon: Sparkles, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF', 'CASHIER'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF', 'CASHIER'] },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { currency, setCurrencyCode } = useCurrency();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#101C2C] text-[#E8EDF3]">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[#304158]">
        <div className="p-2 rounded-[10px] bg-[#17263B] border border-[#C6A56B]/40 text-[#C6A56B]">
          <Boxes className="w-5 h-5" />
        </div>
        <div>
          <div className="font-heading font-bold text-white tracking-tight text-lg leading-tight">
            StockFlow
          </div>
          <div className="text-[11px] uppercase tracking-[0.12em] text-[#C6A56B]">
            Command Center
          </div>
        </div>
      </div>

      {/* Currency Selector inside sidebar */}
      <div className="px-4 py-3 border-b border-[#304158]/70 bg-[#17263B]/50">
        <label
          htmlFor="sidebar-currency"
          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#98A2B3] mb-1.5"
        >
          <Coins className="w-3 h-3 text-[#C6A56B]" />
          Display Currency
        </label>
        <select
          id="sidebar-currency"
          value={currency.code}
          onChange={(e) => setCurrencyCode(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-[8px] bg-[#101C2C] border border-[#304158] text-xs font-medium text-white focus:outline-none focus:border-[#C6A56B]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol.trim()}) — {c.name}
            </option>
          ))}
        </select>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#23364D] text-white border-l-2 border-[#C6A56B]'
                    : 'text-[#E8EDF3]/80 hover:bg-[#17263B] hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 text-[#C6A56B]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#304158] bg-[#17263B]/60">
        <div className="text-sm font-semibold text-white truncate">{user.name}</div>
        <div className="text-[11px] uppercase tracking-wider text-[#D8BE8A] mb-3">
          {user.role.replace('_', ' ')}
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#E8EDF3] bg-[#101C2C] border border-[#304158] rounded-[8px] hover:border-[#C6A56B] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 text-[#C6A56B]" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F2EA]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#304158]">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101C2C]/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#E8EDF3] hover:bg-[#23364D]"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-[#101C2C] text-white border-b border-[#304158] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-2 -ml-2 rounded-lg text-[#E8EDF3] hover:bg-[#23364D]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-heading font-bold text-white">StockFlow</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Display currency"
              value={currency.code}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="px-2 py-1 rounded-[8px] bg-[#17263B] border border-[#304158] text-xs text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#23364D] text-[#D8BE8A] border border-[#C6A56B]/30">
              {user.role.replace('_', ' ')}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile bottom quick nav */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#101C2C] border-t border-[#304158] flex justify-around py-2 px-1"
        >
          {visibleNav.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'text-[#C6A56B]' : 'text-[#E8EDF3]/70'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-[64px]">{item.label.split(' ')[0]}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
