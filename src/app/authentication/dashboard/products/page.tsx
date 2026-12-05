'use client';

import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import Loading from '@/Components/Common/Loading';
import type { InventoryStatus } from '@/models/productsSchema';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiBox,
  FiEdit2,
  FiExternalLink,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiVideo,
} from 'react-icons/fi';
import Swal from 'sweetalert2';

// ============================================================================
// Types & Constants
// ============================================================================

interface ProductListItem {
  _id: string;
  title: string;
  brand: string;
  sku: string;
  subCategories?: string[];
  price: {
    basePrice: number;
    discountPrice?: number;
    currency?: string;
  };
  stock: number;
  inventoryStatus: InventoryStatus;
  mainImage: string;
  videoUrl?: string;
}

const CATEGORIES = [
  'All',
  'Skincare',
  'Makeup',
  'Haircare',
  'Fragrances',
  'Body Care',
  'Gift Sets',
] as const;

const STATUS_FILTERS: Array<'All' | InventoryStatus> = [
  'All',
  'In Stock',
  'Out of Stock',
  'Discontinued',
];

function getThemeAlertColors(): {
  brandColor: string;
  surfaceColor: string;
  textColor: string;
} {
  const styles = getComputedStyle(document.documentElement);
  return {
    brandColor: styles.getPropertyValue('--theme-primary').trim() || '#ec6c86',
    surfaceColor: styles.getPropertyValue('--theme-surface').trim() || '#ffffff',
    textColor: styles.getPropertyValue('--theme-text').trim() || '#1f1f24',
  };
}

// ============================================================================
// Component
// ============================================================================

export default function DashboardProductsPage(): ReactElement {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | InventoryStatus>('All');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [busyId, setBusyId] = useState<string>('');

  const fetchProducts = useCallback(async (): Promise<void> => {
    setErrorMessage('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (searchQuery) params.set('search', searchQuery);
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        success?: boolean;
        products?: ProductListItem[];
        totalCount?: number;
        totalPages?: number;
        error?: string;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load products.');
      }

      setProducts(data.products ?? []);
      setTotalCount(data.totalCount ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Quick toggle between In Stock and Out of Stock
  const handleToggleStatus = async (product: ProductListItem): Promise<void> => {
    const nextStatus: InventoryStatus =
      product.inventoryStatus === 'In Stock' ? 'Out of Stock' : 'In Stock';
    setBusyId(product._id);

    try {
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: product._id, inventoryStatus: nextStatus }),
      });

      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p._id === product._id ? { ...p, inventoryStatus: nextStatus } : p)),
        );
      }
    } catch (error: unknown) {
      console.error('Status update error:', error);
    } finally {
      setBusyId('');
    }
  };

  // Delete product with Theme-Matched SweetAlert2 confirmation
  const handleDeleteProduct = async (id: string, title: string): Promise<void> => {
    const { brandColor, surfaceColor, textColor } = getThemeAlertColors();

    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Deleting "${title}" is permanent. This action will remove it from the catalog.`,
      icon: 'warning',
      iconColor: brandColor,
      background: surfaceColor,
      color: textColor,
      showCancelButton: true,
      confirmButtonColor: brandColor,
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    setBusyId(id);
    setErrorMessage('');

    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { success?: boolean; error?: string };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete product.');
      }

      setProducts((prev) => prev.filter((p) => p._id !== id));
      setTotalCount((c) => Math.max(0, c - 1));

      await Swal.fire({
        title: 'Deleted!',
        text: `"${title}" has been deleted from the catalog.`,
        icon: 'success',
        iconColor: brandColor,
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Could not delete product.';
      setErrorMessage(message);

      await Swal.fire({
        title: 'Delete Failed',
        text: message,
        icon: 'error',
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } finally {
      setBusyId('');
    }
  };

  const inStockCount = products.filter((p) => p.inventoryStatus === 'In Stock').length;
  const outOfStockCount = products.filter((p) => p.inventoryStatus !== 'In Stock').length;

  return (
    <AdminCheck>
      <section className='max-w-7xl mx-auto font-sans pb-12 space-y-6'>
        {/* Top Header */}
        <div className='rounded-3xl border border-line bg-brand-soft/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div>
            <span className='inline-block rounded-full bg-brand px-3 py-0.5 text-[11px] font-bold text-brand-foreground uppercase tracking-wider mb-1'>
              Seller Central &bull; Manage Inventory
            </span>
            <h1 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
              Cosmetik Point Products
            </h1>
            <p className='text-sm text-ink-muted mt-0.5'>
              Live MongoDB catalog — search, filter, edit, or manage listings.
            </p>
          </div>

          <div className='flex items-center gap-2.5 shrink-0'>
            <button
              type='button'
              onClick={() => {
                setLoading(true);
                fetchProducts();
              }}
              aria-label='Refresh product list'
              className='p-2.5 rounded-full border border-line bg-surface text-ink-muted hover:border-brand hover:text-brand transition cursor-pointer'
            >
              <FiRefreshCw className={loading ? 'animate-spin' : ''} />
            </button>

            <Link
              href='/authentication/dashboard/add-item'
              className='inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-5 py-2.5 text-sm font-semibold shadow-xs transition'
            >
              <FiPlus /> Add New Product
            </Link>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div className='rounded-2xl border border-line bg-card-pink/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Total Catalog Items
            </p>
            <p className='font-display text-2xl font-bold text-ink mt-1'>{totalCount}</p>
          </div>
          <div className='rounded-2xl border border-line bg-card-mint/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              In Stock (This Page)
            </p>
            <p className='font-display text-2xl font-bold text-emerald-700 mt-1'>{inStockCount}</p>
          </div>
          <div className='rounded-2xl border border-line bg-card-lavender/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Out / Discontinued
            </p>
            <p className='font-display text-2xl font-bold text-brand mt-1'>{outOfStockCount}</p>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className='rounded-2xl border border-line bg-surface p-4 shadow-xs flex flex-col md:flex-row gap-3'>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearchQuery(searchInput.trim());
            }}
            className='flex-1 flex gap-2'
          >
            <div className='relative flex-1'>
              <FiSearch className='absolute left-3.5 top-3 text-ink-muted' />
              <input
                type='search'
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder='Search by product title, brand, or SKU...'
                className='w-full rounded-full border border-line bg-surface-muted pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30'
              />
            </div>
            <button
              type='submit'
              className='rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-5 py-2 text-xs font-semibold transition cursor-pointer'
            >
              Search
            </button>
          </form>

          <div className='flex flex-wrap gap-2'>
            <select
              aria-label='Filter by category'
              value={categoryFilter}
              onChange={(e) => {
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
              className='rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  Category: {cat}
                </option>
              ))}
            </select>

            <select
              aria-label='Filter by status'
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as 'All' | InventoryStatus);
              }}
              className='rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
            >
              {STATUS_FILTERS.map((st) => (
                <option key={st} value={st}>
                  Status: {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role='alert'
            className='rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2'
          >
            <FiAlertCircle className='shrink-0' />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading or Product Table */}
        {loading ? (
          <Loading message='Loading Cosmetik Point inventory...' />
        ) : products.length === 0 ? (
          <div className='rounded-3xl border border-line bg-surface p-12 text-center'>
            <FiBox className='mx-auto text-4xl text-brand mb-3 opacity-80' />
            <h2 className='font-display text-xl font-bold text-ink'>
              No products found in database
            </h2>
            <p className='text-sm text-ink-muted mt-1 mb-5'>
              Publish your first cosmetic item from the Add Item page to see it here.
            </p>
            <Link
              href='/authentication/dashboard/add-item'
              className='inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-6 py-2.5 text-sm font-semibold transition'
            >
              <FiPlus /> Add Your First Product
            </Link>
          </div>
        ) : (
          <div className='rounded-2xl border border-line bg-surface shadow-xs overflow-hidden'>
            <div className='overflow-x-auto'>
              <table className='w-full text-left border-collapse'>
                <thead>
                  <tr className='border-b border-line bg-surface-muted text-[11px] font-bold uppercase tracking-wider text-ink-muted'>
                    <th className='py-3.5 px-4'>Product</th>
                    <th className='py-3.5 px-4'>SKU &amp; Category</th>
                    <th className='py-3.5 px-4'>Price (BDT)</th>
                    <th className='py-3.5 px-4'>Stock</th>
                    <th className='py-3.5 px-4'>Status</th>
                    <th className='py-3.5 px-4 text-right'>Actions</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-line text-sm'>
                  {products.map((product) => {
                    const base = product.price?.basePrice ?? 0;
                    const offer = product.price?.discountPrice;
                    const hasOffer = typeof offer === 'number' && offer > 0 && offer < base;
                    const isBusy = busyId === product._id;

                    return (
                      <tr key={product._id} className='hover:bg-brand-soft/25 transition-colors'>
                        {/* Thumbnail + Title */}
                        <td className='py-3.5 px-4'>
                          <div className='flex items-center gap-3 min-w-[230px]'>
                            <img
                              src={product.mainImage}
                              alt={product.title}
                              className='h-12 w-12 rounded-xl object-cover border border-line bg-surface-muted shrink-0'
                            />
                            <div className='min-w-0'>
                              <p className='font-semibold text-ink truncate max-w-[260px]'>
                                {product.title}
                              </p>
                              <div className='flex items-center gap-2 text-xs text-ink-muted mt-0.5'>
                                <span>{product.brand}</span>
                                {product.videoUrl && (
                                  <span className='inline-flex items-center gap-1 rounded-full bg-card-sky px-2 py-0.5 text-[10px] font-semibold text-ink'>
                                    <FiVideo /> Video
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* SKU & Category */}
                        <td className='py-3.5 px-4 whitespace-nowrap'>
                          <p className='font-mono text-xs font-semibold text-ink'>{product.sku}</p>
                          <span className='inline-block mt-1 rounded-full bg-brand-soft text-brand px-2.5 py-0.5 text-[11px] font-medium'>
                            {product.subCategories?.[0] || 'Cosmetics'}
                          </span>
                        </td>

                        {/* BDT Price */}
                        <td className='py-3.5 px-4 whitespace-nowrap'>
                          <p className='font-bold text-ink'>
                            ৳ {(hasOffer ? offer : base).toLocaleString()}
                          </p>
                          {hasOffer && (
                            <del className='text-xs text-ink-muted'>৳ {base.toLocaleString()}</del>
                          )}
                        </td>

                        {/* Stock */}
                        <td className='py-3.5 px-4 whitespace-nowrap font-semibold text-ink'>
                          {product.stock} pcs
                        </td>

                        {/* Status Toggle Button */}
                        <td className='py-3.5 px-4 whitespace-nowrap'>
                          <button
                            type='button'
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(product)}
                            title='Click to toggle stock status'
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                              product.inventoryStatus === 'In Stock'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                            }`}
                          >
                            {product.inventoryStatus}
                          </button>
                        </td>

                        {/* Actions: Edit, View & Delete */}
                        <td className='py-3.5 px-4 whitespace-nowrap text-right'>
                          <div className='inline-flex items-center gap-2'>
                            <Link
                              href={`/authentication/dashboard/products/edit/${product._id}`}
                              title='Edit / Update product'
                              aria-label={`Edit ${product.title}`}
                              className='p-2 rounded-full border border-line bg-brand-soft/60 text-brand hover:bg-brand hover:text-brand-foreground transition'
                            >
                              <FiEdit2 />
                            </Link>
                            <Link
                              href={`/product/details/${product._id}`}
                              title='View product page'
                              className='p-2 rounded-full border border-line text-ink-muted hover:border-brand hover:text-brand transition'
                            >
                              <FiExternalLink />
                            </Link>
                            <button
                              type='button'
                              disabled={isBusy}
                              onClick={() => handleDeleteProduct(product._id, product.title)}
                              aria-label={`Delete ${product.title}`}
                              className='p-2 rounded-full border border-line text-ink-muted hover:border-red-300 hover:text-red-600 transition cursor-pointer disabled:opacity-50'
                            >
                              <FiTrash2 />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className='border-t border-line px-4 py-3 flex items-center justify-between text-xs text-ink-muted'>
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className='flex gap-2'>
                  <button
                    type='button'
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className='rounded-full border border-line px-3.5 py-1.5 font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    Previous
                  </button>
                  <button
                    type='button'
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className='rounded-full border border-line px-3.5 py-1.5 font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </AdminCheck>
  );
}
