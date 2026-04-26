import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { MapPin, CreditCard, CheckCircle, ChevronRight, Plus, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { cartAPI, orderAPI } from '../api';
import useCartStore from '../store/cartStore';
import useAuthStore from '../store/authStore';
import { formatPrice } from '../utils';

const STEPS = [
  { id: 'cart', label: 'Cart', icon: '🛒' },
  { id: 'address', label: 'Address', icon: '📍' },
  { id: 'payment', label: 'Payment', icon: '💳' },
  { id: 'confirm', label: 'Confirm', icon: '✅' },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { clearCart } = useCartStore();
  const [step, setStep] = useState(1); // 1=address, 2=payment, 3=review
  const [shippingAddress, setShippingAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);

  const { register, handleSubmit, formState: { errors } } = useForm();

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartAPI.get().then((r) => r.data.data),
  });

  const placeOrderMutation = useMutation({
    mutationFn: (data) => orderAPI.place(data),
    onSuccess: ({ data }) => {
      clearCart();
      navigate(`/order-success/${data.data._id}`);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to place order'),
  });

  const items = cart?.items || [];
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const couponDiscount = cart?.couponDiscount || 0;
  const shipping = subtotal > 499 ? 0 : 49;
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal - couponDiscount + shipping + tax;

  const handleAddressSubmit = (data) => {
    setShippingAddress(data);
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    if (!shippingAddress) { toast.error('Please add delivery address'); return; }

    const orderItems = items.map((item) => ({
      productId: item.product._id || item.product,
      quantity: item.quantity,
      selectedVariants: item.selectedVariants || [],
    }));

    placeOrderMutation.mutate({
      items: orderItems,
      shippingAddress,
      paymentMethod,
      couponCode: couponApplied,
    });
  };

  if (isLoading) {
    return <div className="container-app py-20 text-center"><div className="skeleton h-96 rounded-2xl max-w-2xl mx-auto" /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="container-app py-20 text-center">
        <span className="text-6xl block mb-4">🛒</span>
        <h2 className="section-title mb-2">Your cart is empty</h2>
        <button onClick={() => navigate('/products')} className="btn-primary btn-sm mt-4">Continue Shopping</button>
      </div>
    );
  }

  return (
    <div className="container-app py-8">
      <h1 className="section-title mb-6">Checkout</h1>

      {/* Step Progress */}
      <div className="flex items-center mb-8 overflow-x-auto no-scrollbar">
        {['Address', 'Payment', 'Review'].map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={`flex items-center gap-2 ${i < step ? 'text-green-600' : i === step - 1 ? 'text-orange-500' : 'text-slate-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i < step - 1 ? 'step-done' : i === step - 1 ? 'step-active' : 'step-pending'}`}>
                {i < step - 1 ? '✓' : i + 1}
              </div>
              <span className="text-sm font-medium whitespace-nowrap">{s}</span>
            </div>
            {i < 2 && <div className={`flex-1 h-0.5 mx-3 min-w-8 ${i < step - 1 ? 'bg-green-400' : 'bg-slate-200 dark:bg-slate-700'}`} />}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-5">
          <AnimatePresence mode="wait">
            {/* STEP 1: Address */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <div className="card p-6">
                  <h2 className="font-display font-bold text-xl text-navy-900 dark:text-white mb-5 flex items-center gap-2">
                    <MapPin size={20} className="text-orange-500" /> Delivery Address
                  </h2>

                  <form onSubmit={handleSubmit(handleAddressSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Full Name *</label>
                      <input {...register('fullName', { required: 'Required' })} defaultValue={user?.name} className={`input ${errors.fullName ? 'input-error' : ''}`} />
                      {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
                    </div>
                    <div>
                      <label className="label">Phone *</label>
                      <input {...register('phone', { required: 'Required', pattern: { value: /^[6-9]\d{9}$/, message: 'Invalid phone' } })} placeholder="10-digit mobile number" className={`input ${errors.phone ? 'input-error' : ''}`} />
                      {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Address Line 1 *</label>
                      <input {...register('addressLine1', { required: 'Required' })} placeholder="House no., street name" className={`input ${errors.addressLine1 ? 'input-error' : ''}`} />
                      {errors.addressLine1 && <p className="text-red-500 text-xs mt-1">{errors.addressLine1.message}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Address Line 2 (Optional)</label>
                      <input {...register('addressLine2')} placeholder="Landmark, area" className="input" />
                    </div>
                    <div>
                      <label className="label">City *</label>
                      <input {...register('city', { required: 'Required' })} className={`input ${errors.city ? 'input-error' : ''}`} />
                      {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city.message}</p>}
                    </div>
                    <div>
                      <label className="label">State *</label>
                      <input {...register('state', { required: 'Required' })} className={`input ${errors.state ? 'input-error' : ''}`} />
                      {errors.state && <p className="text-red-500 text-xs mt-1">{errors.state.message}</p>}
                    </div>
                    <div>
                      <label className="label">Pincode *</label>
                      <input {...register('pincode', { required: 'Required', pattern: { value: /^\d{6}$/, message: '6-digit pincode' } })} className={`input ${errors.pincode ? 'input-error' : ''}`} />
                      {errors.pincode && <p className="text-red-500 text-xs mt-1">{errors.pincode.message}</p>}
                    </div>
                    <div>
                      <label className="label">Address Type</label>
                      <select {...register('type')} className="input">
                        <option value="home">🏠 Home</option>
                        <option value="work">🏢 Work</option>
                        <option value="other">📍 Other</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <button type="submit" className="btn-primary btn-lg w-full gap-2">
                        Continue to Payment <ChevronRight size={18} />
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Payment */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <div className="card p-6">
                  <h2 className="font-display font-bold text-xl text-navy-900 dark:text-white mb-5 flex items-center gap-2">
                    <CreditCard size={20} className="text-orange-500" /> Payment Method
                  </h2>

                  <div className="space-y-3 mb-6">
                    {[
                      { id: 'cod', label: 'Cash on Delivery', desc: 'Pay when order arrives', icon: '💵' },
                      { id: 'razorpay', label: 'Razorpay', desc: 'UPI, Cards, Net Banking, Wallets', icon: '💳' },
                      { id: 'stripe', label: 'Stripe', desc: 'International credit/debit cards', icon: '🌐' },
                    ].map((method) => (
                      <label
                        key={method.id}
                        className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === method.id ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          value={method.id}
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          className="hidden"
                        />
                        <span className="text-2xl">{method.icon}</span>
                        <div className="flex-1">
                          <p className="font-semibold text-navy-900 dark:text-white text-sm">{method.label}</p>
                          <p className="text-xs text-slate-400">{method.desc}</p>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === method.id ? 'border-orange-500' : 'border-slate-300'}`}>
                          {paymentMethod === method.id && <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />}
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setStep(1)} className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 flex-1">
                      ← Back
                    </button>
                    <button onClick={() => setStep(3)} className="btn-primary flex-1 gap-2">
                      Review Order <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Review */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="card p-6">
                  <h2 className="font-display font-bold text-xl text-navy-900 dark:text-white mb-5 flex items-center gap-2">
                    <CheckCircle size={20} className="text-orange-500" /> Review Order
                  </h2>

                  {/* Delivery address summary */}
                  {shippingAddress && (
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-5">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-sm text-navy-900 dark:text-white">Delivering to</p>
                        <button onClick={() => setStep(1)} className="text-xs text-orange-500 hover:underline">Change</button>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{shippingAddress.fullName}</p>
                      <p className="text-sm text-slate-500">{shippingAddress.addressLine1}, {shippingAddress.city}, {shippingAddress.state} - {shippingAddress.pincode}</p>
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-3 mb-5">
                    {items.map((item) => {
                      const p = item.product;
                      return (
                        <div key={item._id} className="flex gap-3 items-center">
                          <img src={p?.images?.[0]?.url || 'https://placehold.co/60x60'} alt={item.title || p?.title} className="w-12 h-12 object-contain bg-slate-50 rounded-lg" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-1">{item.title || p?.title}</p>
                            <p className="text-xs text-slate-400">Qty: {item.quantity}</p>
                          </div>
                          <p className="font-bold text-sm text-orange-500">{formatPrice(item.price * item.quantity)}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setStep(2)} className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 flex-1">← Back</button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={placeOrderMutation.isLoading}
                      className="btn-primary flex-1 gap-2"
                    >
                      {placeOrderMutation.isLoading ? 'Placing Order…' : 'Place Order 🎉'}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Order Summary Sidebar */}
        <div>
          <div className="card p-5 sticky top-24">
            <h3 className="font-display font-bold text-lg text-navy-900 dark:text-white mb-4">Order Summary</h3>

            {/* Items count */}
            <p className="text-sm text-slate-500 mb-4">{items.length} item{items.length > 1 ? 's' : ''}</p>

            {/* Coupon */}
            <div className="mb-4">
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="input text-sm flex-1"
                />
                <button
                  onClick={async () => {
                    try {
                      const { data } = await cartAPI.applyCoupon(couponCode);
                      setCouponApplied(couponCode);
                      toast.success(data.message);
                    } catch (err) {
                      toast.error(err?.response?.data?.message || 'Invalid coupon');
                    }
                  }}
                  className="btn-primary btn-sm px-4"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Price breakdown */}
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Coupon Discount</span><span>-{formatPrice(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1"><Truck size={13} /> Shipping</span>
                <span>{shipping === 0 ? <span className="text-green-600 font-medium">FREE</span> : formatPrice(shipping)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Tax (18% GST)</span><span>{formatPrice(tax)}</span>
              </div>
              <div className="flex justify-between font-bold text-navy-900 dark:text-white text-base pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Total</span>
                <span className="text-orange-500">{formatPrice(total)}</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 flex items-center gap-1">
              🔒 Secure & encrypted checkout
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
