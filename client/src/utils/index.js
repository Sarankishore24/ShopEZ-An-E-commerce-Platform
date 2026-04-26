// Format currency (INR)
export const formatPrice = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

// Relative time
export const timeAgo = (date) => {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
};

// Format date
export const formatDate = (date, opts = {}) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', ...opts,
  });

// Discount percentage
export const discountPercent = (original, discounted) =>
  original > 0 ? Math.round(((original - discounted) / original) * 100) : 0;

// Truncate text
export const truncate = (str, max = 80) =>
  str?.length > max ? str.slice(0, max) + '…' : str;

// Debounce
export const debounce = (fn, delay = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

// Generate star array [1-5]
export const starArray = (rating) =>
  Array.from({ length: 5 }, (_, i) => ({
    filled: i < Math.floor(rating),
    half: i === Math.floor(rating) && rating % 1 >= 0.5,
  }));

// Capitalize
export const capitalize = (str) => str?.charAt(0).toUpperCase() + str?.slice(1).replace(/_/g, ' ');

// Order status colors
export const orderStatusColor = (status) => {
  const map = {
    pending: 'badge-gray',
    confirmed: 'badge-blue',
    processing: 'badge-blue',
    shipped: 'badge-orange',
    out_for_delivery: 'badge-orange',
    delivered: 'badge-green',
    cancelled: 'badge-red',
    returned: 'badge-red',
  };
  return map[status] || 'badge-gray';
};

// Payment status colors
export const paymentStatusColor = (status) => {
  const map = { pending: 'badge-gray', paid: 'badge-green', failed: 'badge-red', refunded: 'badge-blue' };
  return map[status] || 'badge-gray';
};

// Class merger (simple)
export const cn = (...classes) => classes.filter(Boolean).join(' ');

// Extract API error message
export const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong';

// Generate initials avatar
export const getInitials = (name = '') => {
  const parts = name.trim().split(' ');
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
};

// Sort options list
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'best_rated', label: 'Best Rated' },
  { value: 'popular', label: 'Most Popular' },
];

// Order status steps
export const ORDER_STEPS = [
  'pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered',
];

export const getOrderStepIndex = (status) => ORDER_STEPS.indexOf(status);
