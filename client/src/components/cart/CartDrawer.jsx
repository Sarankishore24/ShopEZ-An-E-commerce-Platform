import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag, Trash2, Plus, Minus, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import { cartAPI } from '../../api';
import { formatPrice } from '../../utils';

export default function CartDrawer() {
  const { isOpen, closeCart, guestItems, updateGuestItem, removeGuestItem, getGuestTotal, getGuestCount } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: cartData, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartAPI.get().then((r) => r.data.data),
    enabled: isAuthenticated && isOpen,
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }) => cartAPI.update(itemId, quantity),
    onSuccess: () => queryClient.invalidateQueries(['cart']),
    onError: () => toast.error('Failed to update cart'),
  });

  const removeMutation = useMutation({
    mutationFn: (itemId) => cartAPI.remove(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries(['cart']);
      toast.success('Item removed');
    },
    onError: () => toast.error('Failed to remove item'),
  });

  const items = isAuthenticated ? (cartData?.items || []) : guestItems;
  const subtotal = isAuthenticated
    ? (cartData?.items || []).reduce((s, i) => s + i.price * i.quantity, 0)
    : getGuestTotal();
  const couponDiscount = cartData?.couponDiscount || 0;
  const total = subtotal - couponDiscount;
  const itemCount = isAuthenticated
    ? (cartData?.items || []).reduce((s, i) => s + i.quantity, 0)
    : getGuestCount();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="overlay"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-slate-900 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="text-orange-500" />
                <h2 className="font-display font-bold text-lg text-navy-900 dark:text-white">
                  Cart
                  {itemCount > 0 && (
                    <span className="ml-2 text-sm font-normal text-slate-400">({itemCount} items)</span>
                  )}
                </h2>
              </div>
              <button onClick={closeCart} className="btn-ghost p-2 rounded-xl">
                <X size={20} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto scrollbar-thin py-3">
              {isLoading ? (
                <div className="space-y-3 px-5">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton h-24 rounded-xl" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
                  <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                    <ShoppingBag size={32} className="text-slate-300" />
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900 dark:text-white">Your cart is empty</p>
                    <p className="text-sm text-slate-400 mt-1">Add products to get started</p>
                  </div>
                  <button onClick={closeCart}>
                    <Link to="/products" className="btn-primary btn-sm">
                      Shop Now
                    </Link>
                  </button>
                </div>
              ) : (
                <div className="px-5 space-y-3">
                  {items.map((item) => {
                    const product = item.product || item;
                    const productId = item._id || item.productId;
                    const image = product?.images?.[0]?.url || item.image;
                    const title = product?.title || item.title;
                    const price = item.price;

                    return (
                      <motion.div
                        key={productId}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="flex gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
                      >
                        <Link to={`/products/${product?.slug || productId}`} onClick={closeCart}>
                          <img
                            src={image || 'https://placehold.co/80x80/f1f5f9/94a3b8?text=P'}
                            alt={title}
                            className="w-16 h-16 object-contain rounded-lg bg-white dark:bg-slate-700 shrink-0"
                          />
                        </Link>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-2 leading-snug">{title}</p>
                          {item.selectedVariants?.length > 0 && (
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.selectedVariants.map((v) => `${v.name}: ${v.value}`).join(', ')}
                            </p>
                          )}
                          <p className="text-orange-500 font-bold text-sm mt-1">{formatPrice(price)}</p>

                          {/* Qty controls */}
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-2 bg-white dark:bg-slate-700 rounded-lg px-2 py-1">
                              <button
                                onClick={() => {
                                  if (item.quantity <= 1) {
                                    isAuthenticated ? removeMutation.mutate(item._id) : removeGuestItem(item.productId);
                                  } else {
                                    isAuthenticated
                                      ? updateMutation.mutate({ itemId: item._id, quantity: item.quantity - 1 })
                                      : updateGuestItem(item.productId, item.quantity - 1);
                                  }
                                }}
                                className="text-slate-500 hover:text-orange-500 transition-colors"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-5 text-center text-sm font-semibold">{item.quantity}</span>
                              <button
                                onClick={() => {
                                  isAuthenticated
                                    ? updateMutation.mutate({ itemId: item._id, quantity: item.quantity + 1 })
                                    : updateGuestItem(item.productId, item.quantity + 1);
                                }}
                                className="text-slate-500 hover:text-orange-500 transition-colors"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <button
                              onClick={() => {
                                isAuthenticated ? removeMutation.mutate(item._id) : removeGuestItem(item.productId);
                              }}
                              className="text-slate-400 hover:text-red-500 transition-colors p-1"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 p-5 space-y-3">
                {/* Totals */}
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Coupon Discount</span>
                      <span>-{formatPrice(couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-navy-900 dark:text-white text-base pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span>Total</span>
                    <span className="text-orange-500">{formatPrice(total)}</span>
                  </div>
                </div>

                <Link
                  to="/checkout"
                  onClick={closeCart}
                  className="flex items-center justify-center gap-2 w-full btn-primary btn-lg"
                >
                  Proceed to Checkout
                  <ChevronRight size={18} />
                </Link>

                <Link
                  to="/cart"
                  onClick={closeCart}
                  className="flex items-center justify-center gap-2 w-full btn btn-ghost text-sm"
                >
                  View Full Cart
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
