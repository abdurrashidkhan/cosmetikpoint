import type { ReactElement } from 'react';
import { BsShieldCheck, BsTruck } from 'react-icons/bs';
import { FiRefreshCw, FiShoppingBag } from 'react-icons/fi';

interface TrustItem {
  title: string;
  subtitle: string;
  pastelClass: string;
  icon: ReactElement;
}

const TRUST_HIGHLIGHTS: TrustItem[] = [
  {
    title: '100% Authentic',
    subtitle: 'Original imported & verified beauty brands only.',
    pastelClass: 'bg-card-pink',
    icon: <BsShieldCheck className='text-2xl text-brand' />,
  },
  {
    title: 'Fast BD Delivery',
    subtitle: 'Inside Dhaka 24–48h & nationwide courier.',
    pastelClass: 'bg-card-mint',
    icon: <BsTruck className='text-2xl text-brand' />,
  },
  {
    title: 'COD & SSLCommerz',
    subtitle: 'Cash on Delivery, bKash, Nagad & Cards.',
    pastelClass: 'bg-card-sky',
    icon: <FiShoppingBag className='text-2xl text-brand' />,
  },
  {
    title: 'Easy 7-Day Return',
    subtitle: 'Hassle-free replacement for damaged items.',
    pastelClass: 'bg-card-lavender',
    icon: <FiRefreshCw className='text-2xl text-brand' />,
  },
];

export function TrustHighlights(): ReactElement {
  return (
    <section className='container mx-auto px-4 mt-14'>
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
        {TRUST_HIGHLIGHTS.map((item) => (
          <div
            key={item.title}
            className={`rounded-3xl border border-line ${item.pastelClass} p-5 flex items-start gap-3.5`}
          >
            <div className='w-11 h-11 rounded-2xl bg-surface flex items-center justify-center shrink-0 shadow-xs'>
              {item.icon}
            </div>
            <div>
              <h3 className='font-display text-base font-bold text-ink'>
                {item.title}
              </h3>
              <p className='text-xs text-ink-muted mt-0.5 leading-relaxed'>
                {item.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default TrustHighlights;
