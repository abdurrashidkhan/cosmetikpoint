import Commitment from '@/Components/Commitment/Commitment';
import Loading from '@/Components/Common/Loading';
import BeautyNewsletter from '@/Components/Home/BeautyNewsletter';
import BestSellingProducts from '@/Components/Home/BestSellingProducts';
import HeroBanner from '@/Components/Home/HeroBanner';
import ShopBySkinConcern from '@/Components/Home/ShopBySkinConcern';
import TopCategories from '@/Components/Home/TopCategories';
import TrustHighlights from '@/Components/Home/TrustHighlights';
import Review from '@/Components/Review/Review';
import type { Metadata } from 'next';
import { Suspense, type ReactElement } from 'react';

export const metadata: Metadata = {
  title: {
    absolute: 'Cosmetik Point | Authentic Cosmetics & Skincare Shop in Bangladesh',
  },
  description:
    'Shop 100% authentic Korean skincare, matte lipsticks, haircare, fragrances, and gift sets at Cosmetik Point Bangladesh with fast nationwide delivery.',
};

export default function Home(): ReactElement {
  return (
    <main className='bg-surface text-ink font-sans pt-28 pb-10'>
      <HeroBanner />
      <TopCategories />
      <Suspense fallback={<Loading message='Loading beauty essentials...' />}>
        <BestSellingProducts />
      </Suspense>
      <ShopBySkinConcern />
      <TrustHighlights />
      <Review />
      <BeautyNewsletter />
      <Commitment />
    </main>
  );
}
