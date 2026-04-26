import { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { SlidersHorizontal, Grid3X3, List, X, ChevronDown, ChevronUp } from 'lucide-react';
import { productAPI } from '../api';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import { SORT_OPTIONS } from '../utils';

const PRICE_RANGES = [
  { label: 'Under ₹500', min: 0, max: 500 },
  { label: '₹500 – ₹2,000', min: 500, max: 2000 },
  { label: '₹2,000 – ₹10,000', min: 2000, max: 10000 },
  { label: '₹10,000 – ₹50,000', min: 10000, max: 50000 },
  { label: 'Above ₹50,000', min: 50000, max: 999999 },
];

const RATINGS = [4, 3, 2, 1];

function FilterSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-sm font-semibold text-navy-900 dark:text-white mb-3"
      >
        {title}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && children}
    </div>
  );
}

export default function ProductListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('grid');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const page = Number(searchParams.get('page') || 1);
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const inStock = searchParams.get('inStock') || '';

  const setParam = useCallback((key, value) => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (value) params.set(key, value); else params.delete(key);
      params.delete('page');
      return params;
    });
  }, [setSearchParams]);

  const clearFilters = () => {
    setSearchParams({ ...(sort !== 'newest' ? { sort } : {}) });
  };

  const hasFilters = category || brand || minPrice || maxPrice || minRating || inStock;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['products', { page, sort, search, category, brand, minPrice, maxPrice, minRating, inStock }],
    queryFn: () => productAPI.getAll({ page, limit: 20, sort, search, category, brand, minPrice, maxPrice, minRating, inStock }).then((r) => r.data.data),
    keepPreviousData: true,
  });

  const products = data?.products || [];
  const pagination = data?.pagination;

  const FilterSidebar = () => (
    <div className="space-y-0">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-navy-900 dark:text-white">Filters</h3>
        {hasFilters && (
          <button onClick={clearFilters} className="text-xs text-orange-500 hover:underline flex items-center gap-1">
            <X size={12} /> Clear all
          </button>
        )}
      </div>

      <FilterSection title="Price Range">
        <div className="space-y-2">
          {PRICE_RANGES.map((range) => {
            const active = minPrice == range.min && maxPrice == range.max;
            return (
              <button
                key={range.label}
                onClick={() => {
                  if (active) { setParam('minPrice', ''); setParam('maxPrice', ''); }
                  else { setParam('minPrice', range.min); setParam('maxPrice', range.max); }
                }}
                className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${active ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Minimum Rating">
        <div className="space-y-2">
          {RATINGS.map((r) => (
            <button
              key={r}
              onClick={() => setParam('minRating', minRating == r ? '' : r)}
              className={`w-full text-left text-sm px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors ${minRating == r ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <div className="flex">
                {[...Array(r)].map((_, i) => <span key={i} className="text-amber-400">★</span>)}
                {[...Array(5 - r)].map((_, i) => <span key={i} className="text-slate-300">★</span>)}
              </div>
              <span>& Up</span>
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Availability">
        <button
          onClick={() => setParam('inStock', inStock === 'true' ? '' : 'true')}
          className={`w-full text-left text-sm px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors ${inStock === 'true' ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50'}`}
        >
          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${inStock === 'true' ? 'bg-orange-500 border-orange-500' : 'border-slate-300'}`}>
            {inStock === 'true' && <span className="text-white text-xs">✓</span>}
          </div>
          In Stock Only
        </button>
      </FilterSection>
    </div>
  );

  return (
    <div className="container-app py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 gap-3">
        <div>
          <h1 className="section-title">{search ? `Results for "${search}"` : 'All Products'}</h1>
          {pagination && (
            <p className="section-subtitle">{pagination.total.toLocaleString()} products found</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Mobile filter toggle */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden btn btn-ghost border border-slate-200 dark:border-slate-700 gap-2 text-sm"
          >
            <SlidersHorizontal size={16} />
            Filters
            {hasFilters && <span className="badge-orange">{[category, brand, minPrice, minRating, inStock].filter(Boolean).length}</span>}
          </button>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setParam('sort', e.target.value)}
            className="input text-sm w-auto pr-8 cursor-pointer"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* View mode */}
          <div className="hidden sm:flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-1">
            <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'hover:bg-white/50'}`}>
              <Grid3X3 size={16} />
            </button>
            <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'hover:bg-white/50'}`}>
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="card p-4 sticky top-24">
            <FilterSidebar />
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="overlay" onClick={() => setSidebarOpen(false)} />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="relative w-72 bg-white dark:bg-slate-900 z-50 overflow-y-auto p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-navy-900 dark:text-white">Filters</h3>
                <button onClick={() => setSidebarOpen(false)} className="btn-ghost p-2 rounded-xl">
                  <X size={18} />
                </button>
              </div>
              <FilterSidebar />
            </motion.div>
          </div>
        )}

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {isLoading || isFetching ? (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
              {[...Array(12)].map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <span className="text-6xl mb-4">🔍</span>
              <h3 className="font-display font-bold text-xl text-navy-900 dark:text-white mb-2">No products found</h3>
              <p className="text-slate-400 mb-5">Try adjusting your filters or search term</p>
              <button onClick={clearFilters} className="btn-primary btn-sm">Clear Filters</button>
            </div>
          ) : (
            <>
              <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
                {products.map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    disabled={!pagination.hasPrev}
                    onClick={() => setParam('page', page - 1)}
                    className="btn btn-ghost border border-slate-200 dark:border-slate-700 btn-sm disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <div className="flex gap-1">
                    {[...Array(Math.min(pagination.totalPages, 7))].map((_, i) => {
                      const p = i + 1;
                      return (
                        <button
                          key={p}
                          onClick={() => setParam('page', p)}
                          className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${p === page ? 'bg-orange-500 text-white' : 'btn-ghost'}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    disabled={!pagination.hasNext}
                    onClick={() => setParam('page', page + 1)}
                    className="btn btn-ghost border border-slate-200 dark:border-slate-700 btn-sm disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
