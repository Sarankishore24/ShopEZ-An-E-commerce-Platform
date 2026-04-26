import { Link, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import {
  Users, Package, ShoppingBag, TrendingUp, Shield, Tag,
  LayoutDashboard, CheckCircle, Clock, AlertCircle,
} from 'lucide-react';
import { adminAPI } from '../../api';
import { formatPrice } from '../../utils';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Sellers', href: '/admin/sellers', icon: Shield },
  { label: 'Coupons', href: '/admin/coupons', icon: Tag },
];

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-5"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">{label}</p>
          <p className="text-2xl font-bold text-navy-900 dark:text-white">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
    </motion.div>
  );
}

export default function AdminDashboard() {
  const location = useLocation();
  const isRoot = location.pathname === '/admin/dashboard';

  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminAPI.getDashboard().then((r) => r.data.data),
    enabled: isRoot,
  });

  const stats = data?.stats;
  const monthlyData = data?.monthlyRevenue?.map((m) => ({
    name: new Date(2024, m._id.month - 1).toLocaleString('default', { month: 'short' }),
    revenue: m.revenue,
    orders: m.orders,
  })) || [];

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-navy-950">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-navy-900 text-white hidden md:flex flex-col py-6">
        <Link to="/" className="px-6 mb-8 flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center text-sm font-bold">S</div>
          <span className="font-display font-bold text-white">ShopEZ <span className="text-xs text-orange-400 font-normal">Admin</span></span>
        </Link>
        <nav className="flex-1 px-3 space-y-1">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = location.pathname.startsWith(href);
            return (
              <Link
                key={href}
                to={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-orange-500 text-white' : 'text-slate-300 hover:bg-white/10'}`}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 mt-4">
          <Link to="/" className="text-xs text-slate-400 hover:text-white transition-colors">← Back to Store</Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {isRoot ? (
          <div className="p-6 space-y-6">
            <div>
              <h1 className="font-display font-bold text-2xl text-navy-900 dark:text-white">Admin Dashboard</h1>
              <p className="text-slate-500 text-sm mt-0.5">Welcome back! Here's what's happening.</p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
              </div>
            ) : (
              <>
                {/* KPI cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard icon={TrendingUp} label="Total Revenue" value={formatPrice(stats?.totalRevenue || 0)} color="bg-green-500" sub="All time" />
                  <StatCard icon={ShoppingBag} label="Total Orders" value={(stats?.totalOrders || 0).toLocaleString()} color="bg-blue-500" sub={`${stats?.pendingOrders} pending`} />
                  <StatCard icon={Package} label="Products" value={(stats?.totalProducts || 0).toLocaleString()} color="bg-purple-500" sub={`${stats?.pendingProducts} pending approval`} />
                  <StatCard icon={Users} label="Users" value={(stats?.totalUsers || 0).toLocaleString()} color="bg-orange-500" sub={`${stats?.pendingSellerApps} seller apps`} />
                </div>

                {/* Alert badges */}
                {(stats?.pendingOrders > 0 || stats?.pendingProducts > 0 || stats?.pendingSellerApps > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {stats?.pendingOrders > 0 && (
                      <Link to="/admin/orders?status=pending" className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 transition-colors">
                        <Clock size={18} className="text-amber-500" />
                        <div>
                          <p className="font-semibold text-sm text-amber-800 dark:text-amber-300">{stats.pendingOrders} Pending Orders</p>
                          <p className="text-xs text-amber-500">Need attention</p>
                        </div>
                      </Link>
                    )}
                    {stats?.pendingProducts > 0 && (
                      <Link to="/admin/products?status=pending" className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl hover:bg-blue-100 transition-colors">
                        <AlertCircle size={18} className="text-blue-500" />
                        <div>
                          <p className="font-semibold text-sm text-blue-800 dark:text-blue-300">{stats.pendingProducts} Products Awaiting Approval</p>
                          <p className="text-xs text-blue-500">Review required</p>
                        </div>
                      </Link>
                    )}
                    {stats?.pendingSellerApps > 0 && (
                      <Link to="/admin/sellers?status=pending" className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-xl hover:bg-purple-100 transition-colors">
                        <CheckCircle size={18} className="text-purple-500" />
                        <div>
                          <p className="font-semibold text-sm text-purple-800 dark:text-purple-300">{stats.pendingSellerApps} Seller Applications</p>
                          <p className="text-xs text-purple-500">Awaiting review</p>
                        </div>
                      </Link>
                    )}
                  </div>
                )}

                {/* Revenue chart */}
                {monthlyData.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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
                    <div className="card p-5">
                      <h3 className="font-semibold text-navy-900 dark:text-white mb-4">Monthly Orders</h3>
                      <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={monthlyData}>
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="orders" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4, fill: '#F97316' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Top products */}
                {data?.topProducts?.length > 0 && (
                  <div className="card p-5">
                    <h3 className="font-semibold text-navy-900 dark:text-white mb-4">Top Selling Products</h3>
                    <div className="space-y-3">
                      {data.topProducts.map((p, i) => (
                        <div key={p._id} className="flex items-center gap-3">
                          <span className="text-slate-400 text-sm w-5">{i + 1}</span>
                          <img src={p.images?.[0]?.url || 'https://placehold.co/40x40'} alt={p.title} className="w-10 h-10 object-contain bg-slate-50 rounded-lg" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-1">{p.title}</p>
                            <p className="text-xs text-slate-400">{p.salesCount} sold</p>
                          </div>
                          <p className="font-bold text-sm text-orange-500">{formatPrice(p.discountPrice || p.price)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="p-6">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
}
