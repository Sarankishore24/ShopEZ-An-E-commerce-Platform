import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Search, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        {/* Illustration */}
        <div className="relative mb-8">
          <div className="text-9xl font-display font-bold text-slate-100 dark:text-slate-800 select-none">404</div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-6xl">🛍️</span>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white mb-3">
          Page Not Found
        </h1>
        <p className="text-slate-500 text-lg mb-8 leading-relaxed">
          Oops! The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary btn-lg gap-2">
            <Home size={18} /> Go Home
          </Link>
          <Link to="/products" className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 btn-lg gap-2">
            <Search size={18} /> Browse Products
          </Link>
        </div>

        <button onClick={() => window.history.back()} className="flex items-center gap-1 text-sm text-slate-400 hover:text-orange-500 transition-colors mx-auto mt-6">
          <ArrowLeft size={14} /> Go back
        </button>
      </motion.div>
    </div>
  );
}
