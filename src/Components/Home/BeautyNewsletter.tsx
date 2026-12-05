'use client';

import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';

export function BeautyNewsletter(): ReactElement {
  const [email, setEmail] = useState<string>('');
  const [subscribed, setSubscribed] = useState<boolean>(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section className='container mx-auto  my-12'>
      <div className='bg-brand-gradient-soft border border-line rounded-3xl p-8 sm:p-10 text-center  mx-auto'>
        <span className='inline-block rounded-full bg-brand text-brand-foreground px-3 py-1 text-xs font-bold uppercase tracking-wider mb-2'>
          Cosmetik Point Club
        </span>
        <h2 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
          Get Exclusive Beauty Deals &amp; Restock Alerts
        </h2>
        <p className='text-sm text-ink-muted mt-2 max-w-lg mx-auto'>
          Join thousands of beauty lovers across Bangladesh for early access to Korean skincare
          drops and seasonal gift boxes.
        </p>

        <form
          onSubmit={handleSubmit}
          className='mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto'
        >
          <input
            type='email'
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (subscribed) setSubscribed(false);
            }}
            placeholder='Enter your email address'
            aria-label='Email for beauty updates'
            className='w-full rounded-full border border-line bg-surface px-5 py-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30'
          />
          <button
            type='submit'
            className='w-full sm:w-auto rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-7 py-3 text-sm font-bold transition cursor-pointer shrink-0'
          >
            Subscribe
          </button>
        </form>

        {subscribed && (
          <p role='status' className='text-xs text-emerald-700 font-semibold mt-3'>
            Welcome to Cosmetik Point Club! Watch your inbox for exclusive offers.
          </p>
        )}
      </div>
    </section>
  );
}

export default BeautyNewsletter;
