import type { ReactElement } from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';

interface SkinConcernCard {
  skinType: string;
  concern: string;
  href: string;
  pastelClass: string;
}

const SKIN_CONCERNS: SkinConcernCard[] = [
  {
    skinType: 'Oily & Acne-Prone',
    concern: 'Oil-control cleansers, niacinamide & lightweight gels',
    href: '/products?search=oily',
    pastelClass: 'bg-card-mint',
  },
  {
    skinType: 'Dry & Dehydrated',
    concern: 'Deep hyaluronic serums, snail mucin & barrier creams',
    href: '/products?search=dry',
    pastelClass: 'bg-card-pink',
  },
  {
    skinType: 'Sensitive Skin',
    concern: 'Fragrance-free soothing toners, centella & sunscreens',
    href: '/products?search=sensitive',
    pastelClass: 'bg-card-sky',
  },
  {
    skinType: 'Glow & Brightening',
    concern: 'Vitamin C, sun protection & dark-spot treatments',
    href: '/products?search=glow',
    pastelClass: 'bg-card-lavender',
  },
];

export function ShopBySkinConcern(): ReactElement {
  return (
    <section className='container mx-auto px-4 mt-14'>
      <div className='mb-6'>
        <span className='inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand mb-1.5'>
          Personalized Skincare
        </span>
        <h2 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
          Shop by Skin Type &amp; Concern
        </h2>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
        {SKIN_CONCERNS.map((item) => (
          <Link
            key={item.skinType}
            href={item.href}
            className={`group rounded-3xl border border-line ${item.pastelClass} p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md hover:border-brand/50 transition-all`}
          >
            <div>
              <h3 className='font-display text-lg font-bold text-ink group-hover:text-brand transition-colors'>
                {item.skinType}
              </h3>
              <p className='text-xs text-ink-muted mt-1.5 leading-relaxed'>
                {item.concern}
              </p>
            </div>
            <span className='inline-flex items-center gap-1.5 text-xs font-bold text-brand'>
              Explore Routine <FiArrowRight />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default ShopBySkinConcern;
