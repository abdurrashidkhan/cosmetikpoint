'use client';

import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import {
  FiCheck,
  FiDroplet,
  FiGlobe,
  FiLayout,
  FiRotateCcw,
  FiSave,
  FiShield,
  FiTruck,
} from 'react-icons/fi';
import Swal from 'sweetalert2';
import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import {
  buildGradientFromHex,
  DEFAULT_SITE_SETTINGS,
  type PublicSiteSettings,
  useTheme,
} from '@/context/ThemeContext/ThemeContext';
import { useAuth } from '@/hooks/useAuth';

export default function SettingsPage(): ReactElement {
  const { user: currentUser } = useAuth();
  const {
    theme,
    customColor,
    setTheme,
    setCustomColor,
    themes,
    siteSettings,
    applyServerSettings,
  } = useTheme();

  // Draft overrides on top of live MongoDB `siteSettings`
  const [draft, setDraft] = useState<Partial<PublicSiteSettings>>({});
  const [saving, setSaving] = useState<boolean>(false);

  const settings: PublicSiteSettings = {
    ...siteSettings,
    ...draft,
    themeId: theme,
    customColor,
  };

  const handleFieldChange = <K extends keyof PublicSiteSettings>(
    key: K,
    value: PublicSiteSettings[K]
  ): void => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setSaving(true);

    const styles = getComputedStyle(document.documentElement);
    const brandColor =
      styles.getPropertyValue('--theme-primary').trim() || '#ec6c86';

    try {
      const idToken = currentUser ? await currentUser.getIdToken() : '';

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify(settings),
      });

      const data = (await res.json()) as {
        success?: boolean;
        settings?: PublicSiteSettings;
        error?: string;
      };

      if (!res.ok || !data.success || !data.settings) {
        throw new Error(data.error || 'Failed to save settings.');
      }

      applyServerSettings(data.settings);
      setDraft({});

      await Swal.fire({
        title: 'Published Live!',
        text: 'Your Cosmetik Point theme, banner & store settings are now live for all visitors.',
        icon: 'success',
        iconColor: brandColor,
        confirmButtonColor: brandColor,
      });
    } catch (error: unknown) {
      await Swal.fire({
        title: 'Save Failed',
        text:
          error instanceof Error ? error.message : 'Could not save settings.',
        icon: 'error',
        confirmButtonColor: brandColor,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = (): void => {
    setDraft(DEFAULT_SITE_SETTINGS);
    setTheme('rose-blossom');
  };

  const inputClass =
    'mt-1.5 w-full rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition';
  const labelClass =
    'block text-xs font-semibold uppercase tracking-wide text-ink-muted';

  return (
    <AdminCheck>
      <section className='max-w-5xl mx-auto font-sans pb-12 space-y-6'>
        {/* Page Header */}
        <div className='rounded-3xl border border-line bg-brand-soft/60 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div>
            <span className='inline-block rounded-full bg-brand px-3 py-0.5 text-[11px] font-bold text-brand-foreground uppercase tracking-wider mb-1'>
              Global Store Customizer
            </span>
            <h1 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
              Cosmetik Point Settings
            </h1>
            <p className='text-sm text-ink-muted mt-0.5'>
              Customize your live theme, colors, hero banner, TopBar contact,
              and delivery fees for all customers.
            </p>
          </div>

          <button
            type='button'
            onClick={handleResetDefaults}
            className='inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-muted hover:border-brand hover:text-brand transition cursor-pointer shrink-0'
          >
            <FiRotateCcw /> Reset Form
          </button>
        </div>

        <form onSubmit={handleSaveSettings} className='space-y-6'>
          {/* 1. Dynamic Theme, Linear Gradient & Color Picker */}
          <div className='rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-5'>
            <div className='flex items-center gap-2.5 border-b border-line pb-3'>
              <div className='p-2 rounded-xl bg-brand-soft text-brand'>
                <FiDroplet className='text-lg' />
              </div>
              <div>
                <h2 className='font-display text-lg font-bold text-ink'>
                  1. Appearance, Linear Gradient &amp; Color Picker
                </h2>
                <p className='text-xs text-ink-muted'>
                  Select a preset gradient or pick any custom color, then click
                  Save &amp; Publish.
                </p>
              </div>
            </div>

            {/* Live Linear Gradient Banner Preview */}
            <div className='bg-brand-gradient rounded-3xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
              <div>
                <p className='text-[11px] font-bold uppercase tracking-widest opacity-90'>
                  {settings.heroBadge}
                </p>
                <h3 className='font-display text-2xl font-bold mt-1'>
                  {settings.heroTitle}
                </h3>
                <p className='text-xs opacity-90 mt-1'>
                  Active Theme:{' '}
                  <span className='font-bold uppercase'>{theme}</span>
                </p>
              </div>
              <span className='inline-block rounded-full bg-white text-ink px-5 py-2 text-xs font-bold shadow-xs shrink-0 text-center'>
                Shop Now
              </span>
            </div>

            {/* 4 Preset Linear Gradient Theme Cards */}
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'>
              {themes.map((item) => {
                const isSelected = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type='button'
                    onClick={() => setTheme(item.id)}
                    aria-pressed={isSelected}
                    className={`relative rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand bg-brand-soft/70 ring-2 ring-brand/25 shadow-xs'
                        : 'border-line bg-surface-muted/60 hover:border-brand/50'
                    }`}
                  >
                    <div className='flex items-center justify-between mb-3'>
                      <span
                        className='h-9 w-16 rounded-full border border-black/10 shadow-xs'
                        style={{ backgroundImage: item.previewGradient }}
                      />
                      {isSelected && (
                        <span className='inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-foreground text-xs'>
                          <FiCheck />
                        </span>
                      )}
                    </div>
                    <p className='font-display text-sm font-bold text-ink'>
                      {item.name}
                    </p>
                    <p className='text-[11px] text-ink-muted mt-0.5'>
                      {item.fontLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom Color Picker */}
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                theme === 'custom'
                  ? 'border-brand bg-brand-soft/60 ring-2 ring-brand/20'
                  : 'border-line bg-surface-muted/50'
              }`}
            >
              <div className='flex items-center gap-3'>
                <span
                  className='h-10 w-10 rounded-full border border-black/10 shrink-0 shadow-xs'
                  style={{ backgroundImage: buildGradientFromHex(customColor) }}
                />
                <div>
                  <p className='font-display text-sm font-bold text-ink'>
                    Custom Brand Color Picker
                  </p>
                  <p className='text-xs text-ink-muted'>
                    Pick any color to generate a matching linear gradient across
                    the site.
                  </p>
                </div>
              </div>

              <label
                htmlFor='custom-color-picker'
                className='inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer hover:border-brand'
              >
                <input
                  id='custom-color-picker'
                  type='color'
                  value={customColor}
                  onChange={(e) => setCustomColor(e.target.value)}
                  className='h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0'
                />
                <span className='font-mono uppercase'>{customColor}</span>
              </label>
            </div>
          </div>

          {/* 2. Hero Banner & Promo Card Content */}
          <div className='rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-4'>
            <div className='flex items-center gap-2.5 border-b border-line pb-3'>
              <div className='p-2 rounded-xl bg-brand-soft text-brand'>
                <FiLayout className='text-lg' />
              </div>
              <div>
                <h2 className='font-display text-lg font-bold text-ink'>
                  2. Home Hero &amp; Promo Banner
                </h2>
                <p className='text-xs text-ink-muted'>
                  Edit the headline, subtitle, and first-order discount card on
                  the homepage.
                </p>
              </div>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <label htmlFor='heroBadge' className={labelClass}>
                  Hero Top Badge
                </label>
                <input
                  id='heroBadge'
                  type='text'
                  value={settings.heroBadge}
                  onChange={(e) => handleFieldChange('heroBadge', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='heroTitle' className={labelClass}>
                  Hero Headline
                </label>
                <input
                  id='heroTitle'
                  type='text'
                  value={settings.heroTitle}
                  onChange={(e) => handleFieldChange('heroTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor='heroSubtitle' className={labelClass}>
                Hero Description
              </label>
              <textarea
                id='heroSubtitle'
                rows={2}
                value={settings.heroSubtitle}
                onChange={(e) =>
                  handleFieldChange('heroSubtitle', e.target.value)
                }
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <label htmlFor='promoTitle' className={labelClass}>
                  Promo Card Title
                </label>
                <input
                  id='promoTitle'
                  type='text'
                  value={settings.promoTitle}
                  onChange={(e) => handleFieldChange('promoTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='promoCode' className={labelClass}>
                  Promo Code
                </label>
                <input
                  id='promoCode'
                  type='text'
                  value={settings.promoCode}
                  onChange={(e) => handleFieldChange('promoCode', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* 3. General Store Information */}
          <div className='rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-4'>
            <div className='flex items-center gap-2.5 border-b border-line pb-3'>
              <div className='p-2 rounded-xl bg-brand-soft text-brand'>
                <FiGlobe className='text-lg' />
              </div>
              <div>
                <h2 className='font-display text-lg font-bold text-ink'>
                  3. Store Contact (TopBar &amp; Footer)
                </h2>
              </div>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <label htmlFor='storeName' className={labelClass}>
                  Store Name
                </label>
                <input
                  id='storeName'
                  type='text'
                  value={settings.storeName}
                  onChange={(e) => handleFieldChange('storeName', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='tagline' className={labelClass}>
                  Store Tagline
                </label>
                <input
                  id='tagline'
                  type='text'
                  value={settings.tagline}
                  onChange={(e) => handleFieldChange('tagline', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='supportEmail' className={labelClass}>
                  Support Email
                </label>
                <input
                  id='supportEmail'
                  type='email'
                  value={settings.supportEmail}
                  onChange={(e) =>
                    handleFieldChange('supportEmail', e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='supportPhone' className={labelClass}>
                  Support Phone (Bangladesh)
                </label>
                <input
                  id='supportPhone'
                  type='tel'
                  value={settings.supportPhone}
                  onChange={(e) =>
                    handleFieldChange('supportPhone', e.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* 4. Shipping & Payment Configuration */}
          <div className='rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-5'>
            <div className='flex items-center gap-2.5 border-b border-line pb-3'>
              <div className='p-2 rounded-xl bg-brand-soft text-brand'>
                <FiTruck className='text-lg' />
              </div>
              <div>
                <h2 className='font-display text-lg font-bold text-ink'>
                  4. Delivery Rates &amp; Payment Gateways (BDT ৳)
                </h2>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
              <div>
                <label htmlFor='dhakaFee' className={labelClass}>
                  Inside Dhaka Fee (৳)
                </label>
                <input
                  id='dhakaFee'
                  type='number'
                  min={0}
                  value={settings.dhakaDeliveryFee}
                  onChange={(e) =>
                    handleFieldChange(
                      'dhakaDeliveryFee',
                      Number(e.target.value || 0)
                    )
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='outsideFee' className={labelClass}>
                  Outside Dhaka Fee (৳)
                </label>
                <input
                  id='outsideFee'
                  type='number'
                  min={0}
                  value={settings.outsideDhakaFee}
                  onChange={(e) =>
                    handleFieldChange(
                      'outsideDhakaFee',
                      Number(e.target.value || 0)
                    )
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor='freeMin' className={labelClass}>
                  Free Delivery Above (৳)
                </label>
                <input
                  id='freeMin'
                  type='number'
                  min={0}
                  value={settings.freeShippingMin}
                  onChange={(e) =>
                    handleFieldChange(
                      'freeShippingMin',
                      Number(e.target.value || 0)
                    )
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
              <label className='flex items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 cursor-pointer'>
                <div>
                  <p className='text-sm font-semibold text-ink'>
                    Cash on Delivery (COD)
                  </p>
                  <p className='text-xs text-ink-muted'>
                    Pay on delivery across Bangladesh
                  </p>
                </div>
                <input
                  type='checkbox'
                  checked={settings.enableCod}
                  onChange={(e) =>
                    handleFieldChange('enableCod', e.target.checked)
                  }
                  className='h-4 w-4 accent-brand rounded'
                />
              </label>

              <label className='flex items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 cursor-pointer'>
                <div>
                  <p className='text-sm font-semibold text-ink'>
                    SSLCommerz (bKash / Nagad / Card)
                  </p>
                  <p className='text-xs text-ink-muted'>
                    Online payment gateway
                  </p>
                </div>
                <input
                  type='checkbox'
                  checked={settings.enableSslcommerz}
                  onChange={(e) =>
                    handleFieldChange('enableSslcommerz', e.target.checked)
                  }
                  className='h-4 w-4 accent-brand rounded'
                />
              </label>
            </div>
          </div>

          {/* 5. Storefront Controls */}
          <div className='rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-4'>
            <div className='flex items-center gap-2.5 border-b border-line pb-3'>
              <div className='p-2 rounded-xl bg-brand-soft text-brand'>
                <FiShield className='text-lg' />
              </div>
              <h2 className='font-display text-lg font-bold text-ink'>
                5. Visibility Controls
              </h2>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <label className='flex items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 cursor-pointer'>
                <div>
                  <p className='text-sm font-semibold text-ink'>
                    Show First Order Promo Card
                  </p>
                  <p className='text-xs text-ink-muted'>
                    Display promo card inside Home Hero Banner
                  </p>
                </div>
                <input
                  type='checkbox'
                  checked={settings.showFirstOrderBanner}
                  onChange={(e) =>
                    handleFieldChange('showFirstOrderBanner', e.target.checked)
                  }
                  className='h-4 w-4 accent-brand rounded'
                />
              </label>

              <label className='flex items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 cursor-pointer'>
                <div>
                  <p className='text-sm font-semibold text-ink'>
                    Maintenance Mode
                  </p>
                  <p className='text-xs text-ink-muted'>
                    Pause customer checkouts during maintenance
                  </p>
                </div>
                <input
                  type='checkbox'
                  checked={settings.maintenanceMode}
                  onChange={(e) =>
                    handleFieldChange('maintenanceMode', e.target.checked)
                  }
                  className='h-4 w-4 accent-brand rounded'
                />
              </label>
            </div>
          </div>

          {/* Save Button */}
          <div className='flex justify-end'>
            <button
              type='submit'
              disabled={saving}
              className='inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-hover disabled:opacity-50 text-brand-foreground px-8 py-3 text-sm font-bold shadow-sm transition cursor-pointer'
            >
              <FiSave /> {saving ? 'Publishing to Live...' : 'Save & Publish Live'}
            </button>
          </div>
        </form>
      </section>
    </AdminCheck>
  );
}
