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
} from 'lucide-react';
import { useAuth, UserRole } from '../lib/auth';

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
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-200">
        <div className="p-2 rounded-xl bg-blue-600 text-white">
          <Boxes className="w-5 h-5" />
        </div>
        <div>
          <div className="font-bold text-slate-900 leading-tight">StockFlow</div>
          <div className="text-xs text-slate-500">Inventory & POS</div>
        </div>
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
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 bg-slate-50/70">
        <div className="text-sm font-semibold text-slate-900 truncate">{user.name}</div>
        <div className="text-xs text-slate-500 mb-3">{user.role.replace('_', ' ')}</div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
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
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900">StockFlow</span>
          </div>
          <span className="text-xs font-medium px-2 py-1 rounded-full bg-blue-50 text-blue-700">
            {user.role.replace('_', ' ')}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile bottom quick nav */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 flex justify-around py-2 px-1"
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
                    isActive ? 'text-blue-600' : 'text-slate-500'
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
