import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart, Heart, Bell, Search, Sun, Moon, Menu, X, User, Package,
  LogOut, Settings, ChevronDown, Store, Shield,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useCartStore from '../../store/cartStore';
import useThemeStore from '../../store/themeStore';
import { productAPI } from '../../api';
import { debounce } from '../../utils';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { getItemCount, getGuestCount, openCart } = useCartStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef(null);

  const cartCount = isAuthenticated ? getItemCount() : getGuestCount();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location]);

  // Debounced search suggestions
  const fetchSuggestions = debounce(async (q) => {
    if (q.length < 2) { setSuggestions([]); return; }
    try {
      const { data } = await productAPI.getSuggestions(q);
      setSuggestions(data.data.slice(0, 6));
    } catch { setSuggestions([]); }
  }, 300);

  const handleSearchChange = (e) => {
    setQuery(e.target.value);
    fetchSuggestions(e.target.value);
    setShowSuggestions(true);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/products?search=${encodeURIComponent(query)}`);
      setShowSuggestions(false);
      setQuery('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { label: 'Products', href: '/products' },
    { label: 'Categories', href: '/categories' },
    { label: 'Deals', href: '/products?isFlashDeal=true' },
  ];

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 dark:bg-navy-900/95 backdrop-blur-lg shadow-sm' : 'bg-white dark:bg-navy-900'} border-b border-slate-100 dark:border-slate-800`}>
      {/* Top bar */}
      <div className="bg-navy-900 dark:bg-black text-white text-xs py-1.5">
        <div className="container-app flex justify-between items-center">
          <span>🚀 Free delivery on orders above ₹499 | Use code <strong>WELCOME10</strong> for 10% off</span>
          <div className="hidden sm:flex items-center gap-4">
            <Link to="/seller/apply" className="hover:text-orange-400 transition-colors">Sell on ShopEZ</Link>
            <span>|</span>
            <Link to="/help" className="hover:text-orange-400 transition-colors">Help</Link>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="container-app py-3">
        <div className="flex items-center gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-sm">
              <Store size={18} className="text-white" />
            </div>
            <span className="font-display font-bold text-xl text-navy-900 dark:text-white">
              Shop<span className="text-orange-500">EZ</span>
            </span>
          </Link>

          {/* Search bar */}
          <div className="flex-1 relative hidden sm:block" ref={searchRef}>
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={handleSearchChange}
                  onFocus={() => query.length > 1 && setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Search for products, brands, categories…"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all"
                />
              </div>
            </form>

            {/* Suggestions dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-card-hover z-50 overflow-hidden"
                >
                  {suggestions.map((product) => (
                    <button
                      key={product._id}
                      className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"
                      onClick={() => {
                        navigate(`/products/${product.slug}`);
                        setShowSuggestions(false);
                        setQuery('');
                      }}
                    >
                      <img
                        src={product.images?.[0]?.url || '/placeholder.jpg'}
                        alt={product.title}
                        className="w-8 h-8 object-cover rounded-lg"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{product.title}</p>
                        <p className="text-xs text-slate-400">{product.brand}</p>
                      </div>
                      <Search size={14} className="ml-auto text-slate-300 shrink-0" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Theme toggle */}
            <button onClick={toggleTheme} className="btn-ghost p-2 rounded-xl" aria-label="Toggle theme">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Cart */}
            <button
              onClick={openCart}
              className="relative btn-ghost p-2 rounded-xl"
              aria-label="Shopping cart"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center min-w-[18px] min-h-[18px]">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {/* Wishlist */}
            {isAuthenticated && (
              <Link to="/wishlist" className="btn-ghost p-2 rounded-xl hidden sm:block" aria-label="Wishlist">
                <Heart size={20} />
              </Link>
            )}

            {/* Notifications */}
            {isAuthenticated && (
              <Link to="/notifications" className="btn-ghost p-2 rounded-xl hidden sm:block" aria-label="Notifications">
                <Bell size={20} />
              </Link>
            )}

            {/* User menu / Auth */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-1.5 btn-ghost px-2 py-1.5 rounded-xl"
                >
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold">
                      {user?.name?.[0] || 'U'}
                    </div>
                  )}
                  <span className="text-sm font-medium hidden md:block">{user?.name?.split(' ')[0]}</span>
                  <ChevronDown size={14} className="hidden md:block" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-card-hover z-50 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <p className="font-semibold text-sm text-navy-900 dark:text-white">{user?.name}</p>
                        <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                        <span className="badge-orange text-[10px] mt-1">{user?.role}</span>
                      </div>

                      <div className="py-1">
                        <MenuItem icon={User} label="My Profile" href="/dashboard/profile" />
                        <MenuItem icon={Package} label="My Orders" href="/dashboard/orders" />
                        <MenuItem icon={Heart} label="Wishlist" href="/wishlist" />
                        {user?.role === 'seller' && (
                          <MenuItem icon={Store} label="Seller Dashboard" href="/seller/dashboard" />
                        )}
                        {user?.role === 'admin' && (
                          <MenuItem icon={Shield} label="Admin Panel" href="/admin/dashboard" />
                        )}
                        <MenuItem icon={Settings} label="Settings" href="/dashboard/settings" />
                      </div>

                      <div className="py-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                        >
                          <LogOut size={15} />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn btn-ghost text-sm hidden sm:flex">Login</Link>
                <Link to="/register" className="btn-primary btn-sm">Sign Up</Link>
              </div>
            )}

            {/* Mobile menu btn */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="btn-ghost p-2 rounded-xl sm:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Nav links - desktop */}
        <nav className="hidden sm:flex items-center gap-6 mt-2">
          {navLinks.map(({ label, href }) => (
            <Link
              key={href}
              to={href}
              className={`nav-link text-sm ${location.pathname === href ? 'nav-link-active font-semibold' : ''}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="sm:hidden overflow-hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-navy-900"
          >
            {/* Mobile search */}
            <div className="container-app py-3">
              <form onSubmit={handleSearch}>
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query}
                    onChange={handleSearchChange}
                    placeholder="Search products…"
                    className="input pl-10"
                  />
                </div>
              </form>
              <nav className="mt-3 space-y-1">
                {navLinks.map(({ label, href }) => (
                  <Link key={href} to={href} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
                    {label}
                  </Link>
                ))}
                {!isAuthenticated && (
                  <>
                    <Link to="/login" className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50">Login</Link>
                    <Link to="/register" className="block px-3 py-2 rounded-lg text-sm font-semibold text-orange-500 hover:bg-orange-50">Sign Up</Link>
                  </>
                )}
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function MenuItem({ icon: Icon, label, href }) {
  return (
    <Link
      to={href}
      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
    >
      <Icon size={15} className="text-slate-400" />
      {label}
    </Link>
  );
}
