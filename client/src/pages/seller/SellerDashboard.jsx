import { Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Package, ShoppingBag, TrendingUp, Store, LayoutDashboard } from 'lucide-react';
import { sellerAPI } from '../../api';
import { formatPrice } from '../../utils';
import useAuthStore from '../../store/authStore';

const NAV = [
  { label: 'Overview', href: '/seller/dashboard', icon: LayoutDashboard },
  { label: 'Products', href: '/seller/products', icon: Package },
  { label: 'Orders', href: '/seller/orders', icon: ShoppingBag },
  { label: 'Analytics', href: '/seller/analytics', icon: TrendingUp },
];

export default function SellerDashboard() {
  const { user } = useAuthStore();
  const location = useLocation();
  const isRoot = location.pathname === '/seller/dashboard';

  if (user?.role !== 'seller' && user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const { data, isLoading } = useQuery({
    queryKey: ['seller-analytics'],
    queryFn: () => sellerAPI.getAnalytics().then((r) => r.data.data),
    enabled: isRoot,
  });

  const monthlyData = data?.monthlyRevenue?.map((m) => ({
    name: new Date(2024, m._id.month - 1).toLocaleString('default', { month: 'short' }),
    revenue: m.revenue,
    orders: m.orders,
  })) || [];

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-navy-950">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 hidden md:flex flex-col py-6">
        <Link to="/" className="px-6 mb-8 flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
            <Store size={16} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-navy-900 dark:text-white">ShopEZ</p>
            <p className="text-[10px] text-slate-400">Seller Portal</p>
          </div>
        </Link>

        {/* Seller info */}
        <div className="px-6 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="w-12 h-12 bg-orange-100 dark:bg-orange-950/30 rounded-xl flex items-center justify-center font-bold text-orange-500 text-lg mb-2">
            {user?.name?.[0]}
          </div>
          <p className="font-medium text-sm text-navy-900 dark:text-white">{user?.name}</p>
          <p className="text-xs text-slate-400">{user?.email}</p>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {NAV.map(({ label, href, icon: Icon }) => {
            const active = location.pathname === href;
            return (
              <Link
                key={href}
                to={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-6">
        {isRoot ? (
          <div className="space-y-6">
            <div>
              <h1 className="font-display font-bold text-2xl text-navy-900 dark:text-white">Seller Dashboard</h1>
              <p className="text-slate-500 text-sm mt-0.5">Track your sales and manage your products</p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
              </div>
            ) : data ? (
              <>
                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Revenue', value: formatPrice(data.totalRevenue || 0), color: 'bg-green-500', icon: TrendingUp },
                    { label: 'Total Orders', value: data.totalOrders || 0, color: 'bg-blue-500', icon: ShoppingBag },
                    { label: 'Active Products', value: data.activeProducts || 0, color: 'bg-purple-500', icon: Package },
                    { label: 'Total Products', value: data.totalProducts || 0, color: 'bg-orange-500', icon: Store },
                  ].map((s) => (
                    <div key={s.label} className="card p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs text-slate-500 mb-1">{s.label}</p>
                          <p className="text-xl font-bold text-navy-900 dark:text-white">{s.value}</p>
                        </div>
                        <div className={`w-9 h-9 rounded-xl ${s.color} flex items-center justify-center`}>
                          <s.icon size={18} className="text-white" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Revenue chart */}
                {monthlyData.length > 0 && (
                  <div className="card p-5">
                    <h3 className="font-semibold text-navy-900 dark:text-white mb-4">Monthly Revenue</h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={monthlyData}>
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                        <Tooltip formatter={(v) => formatPrice(v)} />
                        <Bar dataKey="revenue" fill="#F97316" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Top products */}
                {data.topProducts?.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-navy-900 dark:text-white">Top Products</h3>
                      <Link to="/seller/products" className="text-orange-500 text-sm hover:underline">View all</Link>
                    </div>
                    <div className="space-y-3">
                      {data.topProducts.map((p, i) => (
                        <div key={p._id} className="flex items-center gap-3">
                          <span className="text-slate-400 text-sm w-5 shrink-0">{i + 1}</span>
                          <img src={p.images?.[0]?.url || 'https://placehold.co/40x40'} alt={p.title} className="w-10 h-10 object-contain bg-slate-50 rounded-lg shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-1">{p.title}</p>
                            <p className="text-xs text-slate-400">{p.salesCount} units sold</p>
                          </div>
                          <p className="font-bold text-sm text-orange-500 shrink-0">{formatPrice(p.discountPrice || p.price)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
