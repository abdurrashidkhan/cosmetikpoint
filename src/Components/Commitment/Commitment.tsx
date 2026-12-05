import type { ReactElement } from 'react';
import { AiOutlineTeam } from 'react-icons/ai';
import { BiDollarCircle } from 'react-icons/bi';
import { CiDeliveryTruck } from 'react-icons/ci';
import { FiRefreshCw } from 'react-icons/fi';
import { MdOutlineVerifiedUser, MdPayment } from 'react-icons/md';

// ============================================================================
// Types & Constants
// ============================================================================

interface CommitmentItem {
  title: string;
  description: string;
  pastelClass: string;
  icon: ReactElement;
}

const COMMITMENTS: CommitmentItem[] = [
  {
    title: 'Great Value (BDT)',
    description:
      'Authentic Korean & international beauty brands at fair prices.',
    pastelClass: 'bg-card-pink',
    icon: <BiDollarCircle className='text-3xl text-brand' />,
  },
  {
    title: 'Nationwide Delivery',
    description:
      'Fast 24–48h delivery in Dhaka and reliable courier all over Bangladesh.',
    pastelClass: 'bg-card-mint',
    icon: <CiDeliveryTruck className='text-3xl text-brand' />,
  },
  {
    title: 'Safe Payment',
    description:
      'Cash on Delivery, bKash, Nagad & Cards secured via SSLCommerz.',
    pastelClass: 'bg-card-sky',
    icon: <MdPayment className='text-3xl text-brand' />,
  },
  {
    title: '100% Authentic',
    description:
      'Every skincare & makeup product is sealed and quality-checked.',
    pastelClass: 'bg-card-lavender',
    icon: <MdOutlineVerifiedUser className='text-3xl text-brand' />,
  },
  {
    title: 'Beauty Support',
    description:
      'Friendly skincare & order assistance whenever you need help.',
    pastelClass: 'bg-card-cream',
    icon: <AiOutlineTeam className='text-3xl text-brand' />,
  },
  {
    title: '7-Day Easy Return',
    description:
      'Hassle-free replacement for any damaged or incorrect product.',
    pastelClass: 'bg-card-pink',
    icon: <FiRefreshCw className='text-2xl text-brand' />,
  },
];

// ============================================================================
// Component
// ============================================================================

export function Commitment(): ReactElement {
  return (
    <section
      aria-label='Our commitments'
      className='container mx-auto px-4 my-12 font-sans'
    >
      <div className='mb-6'>
        <span className='inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand mb-1.5'>
          Why Cosmetik Point
        </span>
        <h2 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
          Our Commitment
        </h2>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4'>
        {COMMITMENTS.map((item) => (
          <div
            key={item.title}
            className={`rounded-3xl border border-line ${item.pastelClass} p-5 text-center flex flex-col items-center shadow-xs hover:shadow-md hover:border-brand/50 transition-all`}
          >
            <div className='w-12 h-12 rounded-2xl bg-surface flex items-center justify-center shadow-xs mb-3'>
              {item.icon}
            </div>
            <h3 className='font-display text-base font-bold text-ink'>
              {item.title}
            </h3>
            <p className='text-xs pt-1.5 text-ink-muted leading-relaxed'>
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Commitment;
