import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CheckCircle, Package, Truck, Clock, Download, ChevronRight } from 'lucide-react';
import { orderAPI } from '../api';
import { formatPrice, formatDate, ORDER_STEPS, getOrderStepIndex, capitalize } from '../utils';

const statusSteps = [
  { key: 'pending', label: 'Order Placed', icon: '📝' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅' },
  { key: 'processing', label: 'Processing', icon: '⚙️' },
  { key: 'shipped', label: 'Shipped', icon: '📦' },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: '🚚' },
  { key: 'delivered', label: 'Delivered', icon: '🎉' },
];

export default function OrderSuccessPage() {
  const { orderId } = useParams();

  const { data: orderData } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderAPI.getById(orderId).then((r) => r.data.data),
    enabled: !!orderId,
  });
  const order = orderData;

  const downloadInvoice = async () => {
    const blob = await orderAPI.getInvoice(orderId).then((r) => r.data);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order?.orderNumber}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const currentStep = order ? getOrderStepIndex(order.status) : 0;

  return (
    <div className="container-app py-10 max-w-3xl">
      {/* Success banner */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 20 }}
        className="text-center mb-10"
      >
        <div className="w-20 h-20 bg-green-100 dark:bg-green-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white mb-2">Order Placed! 🎉</h1>
        <p className="text-slate-500">
          Thank you for your order. We'll send you updates via email.
        </p>
        {order && (
          <div className="inline-flex items-center gap-2 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl px-5 py-3 mt-4">
            <Package size={18} className="text-orange-500" />
            <span className="font-semibold text-navy-900 dark:text-white">Order #{order.orderNumber}</span>
          </div>
        )}
      </motion.div>

      {order && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-5"
        >
          {/* Order tracking timeline */}
          <div className="card p-6">
            <h2 className="font-display font-bold text-lg text-navy-900 dark:text-white mb-5 flex items-center gap-2">
              <Truck size={20} className="text-orange-500" />
              Order Status
            </h2>

            <div className="relative">
              {/* Connecting line */}
              <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-slate-200 dark:bg-slate-700" />

              <div className="space-y-6">
                {statusSteps.map((s, i) => {
                  const done = i <= currentStep;
                  const active = i === currentStep;
                  return (
                    <div key={s.key} className="flex items-start gap-4 relative">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 z-10 transition-all ${done ? 'bg-green-500 text-white shadow-md' : active ? 'bg-orange-500 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                        {done ? '✓' : s.icon}
                      </div>
                      <div className={`flex-1 pt-1.5 ${done ? 'opacity-100' : 'opacity-40'}`}>
                        <p className={`font-semibold text-sm ${active ? 'text-orange-500' : done ? 'text-navy-900 dark:text-white' : 'text-slate-400'}`}>{s.label}</p>
                        {active && order.statusHistory?.[currentStep] && (
                          <p className="text-xs text-slate-400 mt-0.5">{formatDate(order.statusHistory[currentStep].timestamp)}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {order.estimatedDelivery && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-sm text-slate-500">
                <Clock size={15} className="text-orange-500" />
                Estimated delivery: <strong className="text-navy-900 dark:text-white">{formatDate(order.estimatedDelivery)}</strong>
              </div>
            )}
          </div>

          {/* Order items */}
          <div className="card p-6">
            <h2 className="font-display font-bold text-lg text-navy-900 dark:text-white mb-4">
              Items Ordered ({order.items?.length})
            </h2>
            <div className="space-y-3">
              {order.items?.map((item) => (
                <div key={item._id} className="flex gap-3 items-center py-2">
                  <img
                    src={item.image || 'https://placehold.co/60x60/f1f5f9/94a3b8?text=P'}
                    alt={item.title}
                    className="w-14 h-14 object-contain bg-slate-50 dark:bg-slate-800 rounded-xl"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-2">{item.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-bold text-sm text-navy-900 dark:text-white">{formatPrice(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            {/* Price summary */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span><span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span><span>-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>Shipping</span><span>{order.shippingCost === 0 ? 'FREE' : formatPrice(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax</span><span>{formatPrice(order.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-navy-900 dark:text-white text-base pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>Total Paid</span>
                <span className="text-orange-500">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          {order.shippingAddress && (
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 dark:text-white mb-2">Delivery Address</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{order.shippingAddress.fullName}</p>
              <p className="text-sm text-slate-500">{order.shippingAddress.addressLine1}</p>
              {order.shippingAddress.addressLine2 && <p className="text-sm text-slate-500">{order.shippingAddress.addressLine2}</p>}
              <p className="text-sm text-slate-500">{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/dashboard/orders" className="btn-primary flex-1 gap-2 justify-center">
              <Package size={18} /> View All Orders
            </Link>
            <button onClick={downloadInvoice} className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 flex-1 gap-2 justify-center">
              <Download size={18} /> Download Invoice
            </button>
            <Link to="/products" className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 flex-1 gap-2 justify-center">
              Continue Shopping <ChevronRight size={18} />
            </Link>
          </div>
        </motion.div>
      )}
    </div>
  );
}
