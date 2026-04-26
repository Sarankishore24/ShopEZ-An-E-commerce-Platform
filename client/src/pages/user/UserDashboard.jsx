import { useState } from 'react';
import { Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Package, Heart, Settings, LogOut, Bell, MapPin } from 'lucide-react';
import { orderAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { formatPrice, formatDate, orderStatusColor, capitalize } from '../../utils';

const NAV = [
  { label: 'Profile', href: '/dashboard/profile', icon: User },
  { label: 'My Orders', href: '/dashboard/orders', icon: Package },
  { label: 'Wishlist', href: '/wishlist', icon: Heart },
  { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
];

export default function UserDashboard() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const isRoot = location.pathname === '/dashboard' || location.pathname === '/dashboard/orders';

  if (!user) return <Navigate to="/login" replace />;

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => orderAPI.getMy({ limit: 10 }).then((r) => r.data.data),
  });

  return (
    <div className="container-app py-8">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="md:w-56 shrink-0">
          <div className="card p-5 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center font-bold text-orange-500 text-xl">
                {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" /> : user.name?.[0]}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-navy-900 dark:text-white text-sm truncate">{user.name}</p>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <span className={`badge ${user.role === 'admin' ? 'badge-red' : user.role === 'seller' ? 'badge-orange' : 'badge-blue'} text-xs`}>
              {user.role}
            </span>
          </div>

          <nav className="card p-2 space-y-0.5">
            {NAV.map(({ label, href, icon: Icon }) => {
              const active = location.pathname === href;
              return (
                <Link
                  key={href}
                  to={href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-500' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors w-full"
            >
              <LogOut size={17} />
              Sign Out
            </button>
          </nav>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {isRoot ? (
            <div className="space-y-5">
              <div>
                <h1 className="section-title">My Orders</h1>
                <p className="section-subtitle">Track and manage your orders</p>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
                </div>
              ) : data?.orders?.length === 0 ? (
                <div className="card p-12 text-center">
                  <span className="text-5xl block mb-4">📦</span>
                  <h3 className="font-bold text-navy-900 dark:text-white mb-2">No orders yet</h3>
                  <p className="text-slate-400 mb-4">Start shopping to see your orders here</p>
                  <Link to="/products" className="btn-primary btn-sm">Shop Now</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {data?.orders?.map((order) => (
                    <motion.div
                      key={order._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="card p-5"
                    >
                      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
                        <div>
                          <p className="font-bold text-navy-900 dark:text-white">#{order.orderNumber}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{formatDate(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={orderStatusColor(order.status)}>{capitalize(order.status)}</span>
                          <span className="font-bold text-orange-500">{formatPrice(order.total)}</span>
                        </div>
                      </div>

                      {/* Items preview */}
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-4">
                        {order.items?.slice(0, 4).map((item) => (
                          <img
                            key={item._id}
                            src={item.image || item.product?.images?.[0]?.url || 'https://placehold.co/48x48'}
                            alt={item.title}
                            className="w-12 h-12 object-contain bg-slate-50 dark:bg-slate-800 rounded-xl shrink-0"
                          />
                        ))}
                        {order.items?.length > 4 && (
                          <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                            +{order.items.length - 4}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        <Link to={`/order-success/${order._id}`} className="btn-primary btn-sm gap-1.5">
                          <Package size={14} /> Track Order
                        </Link>
                        {['pending', 'confirmed'].includes(order.status) && (
                          <button className="btn btn-danger btn-sm">Cancel</button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
}
