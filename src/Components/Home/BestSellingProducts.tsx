'use client';

import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiPlus, FiVideo } from 'react-icons/fi';
import Swal from 'sweetalert2';
import Loading from '@/Components/Common/Loading';

interface HomeProductItem {
  _id: string;
  title: string;
  brand: string;
  subCategories?: string[];
  price: {
    basePrice: number;
    discountPrice?: number;
  };
  stock: number;
  inventoryStatus: string;
  mainImage: string;
  videoUrl?: string;
}

const CART_STORAGE_KEY = 'cosmetikpoint-cart';
const CART_EVENT = 'cosmetikpoint-cart-change';
const FILTER_TABS = ['All', 'Skincare', 'Makeup', 'Haircare', 'Gift Sets'] as const;

const PASTEL_CARD_CLASSES = [
  'bg-card-pink',
  'bg-card-mint',
  'bg-card-sky',
  'bg-card-lavender',
  'bg-card-cream',
] as const;

function getThemePrimaryColor(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue('--theme-primary')
      .trim() || '#ec6c86'
  );
}

export function BestSellingProducts(): ReactElement {
  const [products, setProducts] = useState<HomeProductItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async (): Promise<void> => {
      try {
        const params = new URLSearchParams({ limit: '8' });
        if (selectedCategory !== 'All') {
          params.set('category', selectedCategory);
        }

        const res = await fetch(`/api/products?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          success?: boolean;
          products?: HomeProductItem[];
        };

        if (isMounted && res.ok && data.success) {
          setProducts(data.products ?? []);
        }
      } catch (error: unknown) {
        console.error('Error loading homepage products:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProducts();
    return () => {
      isMounted = false;
    };
  }, [selectedCategory]);

  const handleCategorySwitch = (tab: string): void => {
    if (tab === selectedCategory) return;
    setLoading(true);
    setSelectedCategory(tab);
  };

  const handleQuickAddToCart = async (
    product: HomeProductItem
  ): Promise<void> => {
    const base = product.price?.basePrice ?? 0;
    const offer = product.price?.discountPrice;
    const finalPrice =
      typeof offer === 'number' && offer > 0 && offer < base ? offer : base;

    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      const existing = raw
        ? (JSON.parse(raw) as Array<{
            _id: string;
            title: string;
            brand?: string;
            price: number;
            originalPrice?: number;
            quantity: number;
            img?: string;
          }>)
        : [];

      const idx = existing.findIndex((item) => item._id === product._id);
      if (idx >= 0) {
        existing[idx].quantity += 1;
      } else {
        existing.push({
          _id: product._id,
          title: product.title,
          brand: product.brand,
          price: finalPrice,
          originalPrice: base > finalPrice ? base : undefined,
          quantity: 1,
          img: product.mainImage,
        });
      }

      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(existing));
      window.dispatchEvent(new Event(CART_EVENT));

      const brandColor = getThemePrimaryColor();
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        iconColor: brandColor,
        title: `Added "${product.title}" to bag`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error: unknown) {
      console.error('Failed to add item to cart:', error);
    }
  };

  return (
    <section className='container mx-auto px-4 mt-14'>
      <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6'>
        <div>
          <span className='inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand mb-1.5'>
            Fresh From Catalog
          </span>
          <h2 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
            Best Selling Cosmetics
          </h2>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {FILTER_TABS.map((tab) => {
            const active = selectedCategory === tab;
            return (
              <button
                key={tab}
                type='button'
                onClick={() => handleCategorySwitch(tab)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-brand text-brand-foreground border-brand shadow-xs'
                    : 'bg-surface text-ink-muted border-line hover:border-brand hover:text-brand'
                }`}
              >
                {tab}
              </button>
            );
          })}
          <Link
            href='/products'
            className='text-sm font-semibold text-brand hover:underline ml-2'
          >
            See All
          </Link>
        </div>
      </div>

      {loading ? (
        <Loading message='Loading beauty essentials...' />
      ) : products.length === 0 ? (
        <div className='rounded-3xl border border-line bg-brand-soft/60 p-10 text-center'>
          <h3 className='font-display text-xl font-bold text-ink'>
            No products found in {selectedCategory}
          </h3>
          <p className='text-sm text-ink-muted mt-1 mb-5'>
            Add cosmetic items from the Admin Dashboard to showcase them here!
          </p>
          <Link
            href='/authentication/dashboard/add-item'
            className='inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-6 py-2.5 text-sm font-semibold transition'
          >
            Add Product in Dashboard <FiArrowRight />
          </Link>
        </div>
      ) : (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5'>
          {products.map((product, index) => {
            const base = product.price?.basePrice ?? 0;
            const offer = product.price?.discountPrice;
            const hasOffer =
              typeof offer === 'number' && offer > 0 && offer < base;
            const finalPrice = hasOffer ? offer : base;
            const discountPct = hasOffer
              ? Math.round(((base - offer) / base) * 100)
              : 0;
            const pastelClass =
              PASTEL_CARD_CLASSES[index % PASTEL_CARD_CLASSES.length];

            return (
              <article
                key={product._id}
                className={`group rounded-3xl border border-line ${pastelClass} p-3.5 shadow-xs hover:shadow-lg hover:border-brand/50 transition-all duration-300 flex flex-col`}
              >
                <Link
                  href={`/product/details/${product._id}`}
                  className='relative overflow-hidden rounded-2xl bg-surface block'
                >
                  {discountPct > 0 && (
                    <span className='absolute top-2.5 left-2.5 z-10 rounded-full bg-brand text-brand-foreground px-3 py-1 text-xs font-bold shadow-xs'>
                      {discountPct}% Off
                    </span>
                  )}

                  {product.videoUrl && (
                    <span className='absolute top-2.5 right-2.5 z-10 rounded-full bg-black/65 text-white px-2.5 py-1 text-[10px] font-semibold inline-flex items-center gap-1'>
                      <FiVideo /> Demo
                    </span>
                  )}

                  <img
                    src={product.mainImage}
                    alt={product.title}
                    loading='lazy'
                    className='w-full h-56 object-cover group-hover:scale-105 transition-transform duration-300'
                  />
                </Link>

                <div className='pt-3 px-1 flex-1 flex flex-col justify-between'>
                  <div>
                    <p className='text-[11px] font-semibold uppercase tracking-wide text-brand'>
                      {product.brand}
                    </p>
                    <Link href={`/product/details/${product._id}`}>
                      <h3 className='font-display text-base font-bold text-ink line-clamp-2 mt-0.5 hover:text-brand transition-colors'>
                        {product.title}
                      </h3>
                    </Link>
                  </div>

                  <div className='flex items-center justify-between gap-2 pt-3 mt-2'>
                    <div>
                      <span className='text-lg font-bold text-ink'>
                        ৳ {finalPrice.toLocaleString()}
                      </span>
                      {hasOffer && (
                        <del className='block text-xs text-ink-muted'>
                          ৳ {base.toLocaleString()}
                        </del>
                      )}
                    </div>

                    <button
                      type='button'
                      onClick={() => handleQuickAddToCart(product)}
                      aria-label={`Add ${product.title} to bag`}
                      title='Add to Bag'
                      className='h-9 w-9 rounded-full bg-brand hover:bg-brand-hover text-brand-foreground flex items-center justify-center shadow-xs transition cursor-pointer shrink-0'
                    >
                      <FiPlus className='text-base' />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default BestSellingProducts;
