'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';
import { BsStars } from 'react-icons/bs';
import { FiArrowRight } from 'react-icons/fi';
import { useTheme } from '@/context/ThemeContext/ThemeContext';

export function HeroBanner(): ReactElement {
  const { siteSettings } = useTheme();

  return (
    <section className='container mx-auto px-4 mt-4'>
      <div className='bg-brand-gradient rounded-[2rem] p-8 sm:p-12 text-white shadow-lg overflow-hidden relative'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10'>
          {/* Left Copy */}
          <div
            className={`${
              siteSettings.showFirstOrderBanner
                ? 'lg:col-span-7'
                : 'lg:col-span-12'
            } space-y-5`}
          >
            <span className='inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-sm px-4 py-1.5 text-xs font-bold uppercase tracking-wider'>
              <BsStars /> {siteSettings.heroBadge}
            </span>

            <h1 className='font-display text-3xl sm:text-5xl font-bold leading-tight'>
              {siteSettings.heroTitle}
            </h1>

            <p className='text-sm sm:text-base text-white/90 max-w-xl leading-relaxed'>
              {siteSettings.heroSubtitle}
            </p>

            <div className='flex flex-wrap items-center gap-3 pt-1'>
              <Link
                href='/products'
                className='inline-flex items-center gap-2 rounded-full bg-white text-ink hover:bg-brand-soft px-7 py-3 text-sm font-bold shadow-sm transition'
              >
                Shop Now <FiArrowRight />
              </Link>
              <Link
                href='/registry-gifting'
                className='inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/15 hover:bg-white/25 text-white px-6 py-3 text-sm font-semibold transition'
              >
                Explore Gift Sets
              </Link>
            </div>
          </div>

          {/* Right Promo Card (Toggled & Customized from Dashboard Settings) */}
          {siteSettings.showFirstOrderBanner && (
            <div className='lg:col-span-5'>
              <div className='rounded-3xl bg-white/95 text-ink p-6 shadow-xl space-y-3'>
                <span className='inline-block rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-bold'>
                  First Order Offer
                </span>
                <h2 className='font-display text-2xl font-bold text-ink'>
                  {siteSettings.promoTitle}
                </h2>
                <p className='text-xs text-ink-muted leading-relaxed'>
                  Apply promo code{' '}
                  <strong className='text-brand font-bold'>
                    {siteSettings.promoCode}
                  </strong>{' '}
                  at checkout. Free delivery nationwide on orders above ৳{' '}
                  {siteSettings.freeShippingMin.toLocaleString()}.
                </p>
                <Link
                  href='/shopping/cart'
                  className='inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline pt-1'
                >
                  View Shopping Bag <FiArrowRight />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
