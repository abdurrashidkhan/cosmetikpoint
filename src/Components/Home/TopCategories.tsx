import type { ReactElement } from 'react';
import Link from 'next/link';
import { BsStars } from 'react-icons/bs';
import {
  FiDroplet,
  FiGift,
  FiHeart,
  FiShoppingBag,
  FiSun,
} from 'react-icons/fi';

interface CategoryTile {
  name: string;
  href: string;
  pastelClass: string;
  icon: ReactElement;
}

const TOP_CATEGORIES: CategoryTile[] = [
  {
    name: 'Skincare',
    href: '/products?category=Skincare',
    pastelClass: 'bg-card-pink',
    icon: <FiDroplet className='text-2xl text-brand' />,
  },
  {
    name: 'Makeup',
    href: '/products?category=Makeup',
    pastelClass: 'bg-card-mint',
    icon: <FiHeart className='text-2xl text-brand' />,
  },
  {
    name: 'Haircare',
    href: '/products?category=Haircare',
    pastelClass: 'bg-card-sky',
    icon: <BsStars className='text-2xl text-brand' />,
  },
  {
    name: 'Fragrances',
    href: '/products?category=Fragrances',
    pastelClass: 'bg-card-lavender',
    icon: <FiSun className='text-2xl text-brand' />,
  },
  {
    name: 'Body Care',
    href: '/products?category=Body%20Care',
    pastelClass: 'bg-card-cream',
    icon: <FiShoppingBag className='text-2xl text-brand' />,
  },
  {
    name: 'Gift Sets',
    href: '/registry-gifting',
    pastelClass: 'bg-card-pink',
    icon: <FiGift className='text-2xl text-brand' />,
  },
];

export function TopCategories(): ReactElement {
  return (
    <section className='container mx-auto px-4 mt-14'>
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h2 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
            Top Categories
          </h2>
          <p className='text-xs sm:text-sm text-ink-muted'>
            Curated skincare, makeup &amp; fragrances for every skin type
          </p>
        </div>
        <Link
          href='/products'
          className='text-sm font-semibold text-brand hover:underline'
        >
          See All
        </Link>
      </div>

      <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4'>
        {TOP_CATEGORIES.map((cat) => (
          <Link
            key={cat.name}
            href={cat.href}
            className={`group rounded-3xl border border-line ${cat.pastelClass} p-5 flex flex-col items-center text-center gap-3 shadow-xs hover:shadow-md hover:border-brand/50 hover:-translate-y-0.5 transition-all`}
          >
            <div className='w-12 h-12 rounded-2xl bg-surface flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform'>
              {cat.icon}
            </div>
            <span className='font-display text-sm font-bold text-ink group-hover:text-brand transition-colors'>
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default TopCategories;
