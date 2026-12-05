'use client';

import { useTheme } from '@/context/ThemeContext/ThemeContext';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { BsFillTelephoneFill } from 'react-icons/bs';
import { HiOutlineMail } from 'react-icons/hi';

const DEFAULT_SUPPORT_PHONE = '+8801617-XXXXXX';
const DEFAULT_SUPPORT_EMAIL = 'support@example.com';

export function TopBar(): ReactElement {
  const { siteSettings } = useTheme();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const supportPhone = isMounted
    ? siteSettings.supportPhone || DEFAULT_SUPPORT_PHONE
    : DEFAULT_SUPPORT_PHONE;

  const supportEmail = isMounted
    ? siteSettings.supportEmail || DEFAULT_SUPPORT_EMAIL
    : DEFAULT_SUPPORT_EMAIL;

  const cleanPhone = supportPhone.replace(/[^+\d]/g, '');

  return (
    <div className='bg-[#0F3460] py-2.5'>
      <div className='container mx-auto px-4'>
        <div className='flex items-center justify-between'>
          {/* Left: Dynamic Store Phone & Support Email from Dashboard */}
          <div className='flex items-center gap-3 md:gap-8'>
            <a
              href={`tel:${cleanPhone || '+8801617000000'}`}
              className='text-white hover:text-rose-200 transition-colors flex items-center text-xs sm:text-sm gap-2'
            >
              <BsFillTelephoneFill className='shrink-0' />
              <span>{supportPhone}</span>
            </a>

            <a
              href={`mailto:${supportEmail}`}
              className='text-white hover:text-rose-200 transition-colors flex items-center text-xs sm:text-sm gap-2'
            >
              <HiOutlineMail className='text-lg shrink-0' />
              <span>{supportEmail}</span>
            </a>
          </div>

          {/* Right: Quick Help Links */}
          <div className='hidden md:flex items-center gap-6 text-white text-xs'>
            <Link href='/support' className='hover:text-rose-200 transition-colors'>
              FAQ&apos;s
            </Link>
            <Link href='/support' className='hover:text-rose-200 transition-colors'>
              Need Help?
            </Link>
            <span>BD | EN</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TopBar;
