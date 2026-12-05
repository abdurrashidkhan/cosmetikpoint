'use client';

import type { ReactElement, ReactNode } from 'react';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';

// ============================================================================
// Types & Theme Presets
// ============================================================================

export type ThemeId =
  | 'rose-blossom'
  | 'luxury-gold'
  | 'botanical-mint'
  | 'midnight-plum'
  | 'custom';

export interface ThemeOption {
  id: Exclude<ThemeId, 'custom'>;
  name: string;
  previewColor: string;
  previewGradient: string;
  fontLabel: string;
}

export interface PublicSiteSettings {
  themeId: ThemeId;
  customColor: string;
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  promoTitle: string;
  promoCode: string;
  showFirstOrderBanner: boolean;
  dhakaDeliveryFee: number;
  outsideDhakaFee: number;
  freeShippingMin: number;
  enableCod: boolean;
  enableSslcommerz: boolean;
  maintenanceMode: boolean;
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  themeId: 'rose-blossom',
  customColor: '#ec6c86',
  storeName: 'Cosmetik Point',
  tagline: 'Authentic Cosmetics & Skincare Shop in Bangladesh',
  supportEmail: 'support@cosmetikpoint.com',
  supportPhone: '+8801617-XXXXXX',
  heroBadge: 'Cosmetik Point Bangladesh',
  heroTitle: 'Your Beauty, Perfected.',
  heroSubtitle:
    'From everyday skincare essentials to luxury matte lipsticks and gift sets — shop 100% authentic beauty products delivered fast across Bangladesh.',
  promoTitle: 'Up to 25% Off First Order Discount',
  promoCode: 'FIRST25',
  showFirstOrderBanner: true,
  dhakaDeliveryFee: 70,
  outsideDhakaFee: 130,
  freeShippingMin: 2000,
  enableCod: true,
  enableSslcommerz: true,
  maintenanceMode: false,
};

export const COSMETIK_THEMES: ThemeOption[] = [
  {
    id: 'rose-blossom',
    name: 'Rose Blossom (Default)',
    previewColor: '#ec6c86',
    previewGradient:
      'linear-gradient(135deg, #f9c5d1 0%, #ec6c86 55%, #d94e6b 100%)',
    fontLabel: 'Playfair + Jakarta',
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Champagne',
    previewColor: '#c58b2b',
    previewGradient:
      'linear-gradient(135deg, #f3dec0 0%, #c58b2b 58%, #9e6a14 100%)',
    fontLabel: 'Playfair + Poppins',
  },
  {
    id: 'botanical-mint',
    name: 'Botanical Skincare',
    previewColor: '#2e8b57',
    previewGradient:
      'linear-gradient(135deg, #a8e6c1 0%, #2e8b57 58%, #1d643d 100%)',
    fontLabel: 'Poppins + Jakarta',
  },
  {
    id: 'midnight-plum',
    name: 'Velvet Plum',
    previewColor: '#8b3a75',
    previewGradient:
      'linear-gradient(135deg, #dfb3d3 0%, #8b3a75 58%, #612050 100%)',
    fontLabel: 'Playfair + Jakarta',
  },
];

const DEFAULT_THEME: ThemeId = 'rose-blossom';
const DEFAULT_CUSTOM_COLOR = '#ec6c86';
const THEME_STORAGE_KEY = 'cosmetikpoint-theme';
const CUSTOM_COLOR_STORAGE_KEY = 'cosmetikpoint-custom-color';
const THEME_EVENT = 'cosmetikpoint-theme-change';

interface ThemeContextValue {
  theme: ThemeId;
  customColor: string;
  setTheme: (nextTheme: ThemeId) => void;
  setCustomColor: (hex: string) => void;
  themes: ThemeOption[];
  siteSettings: PublicSiteSettings;
  applyServerSettings: (next: PublicSiteSettings) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  customColor: DEFAULT_CUSTOM_COLOR,
  setTheme: () => {},
  setCustomColor: () => {},
  themes: COSMETIK_THEMES,
  siteSettings: DEFAULT_SITE_SETTINGS,
  applyServerSettings: () => {},
});

// ============================================================================
// Color Helpers
// ============================================================================

function normalizeHex(hex: string): string {
  const cleaned = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : DEFAULT_CUSTOM_COLOR;
}

function mixHexWith(
  hex: string,
  target: [number, number, number],
  ratio: number
): string {
  const safe = normalizeHex(hex).slice(1);
  const r = parseInt(safe.slice(0, 2), 16);
  const g = parseInt(safe.slice(2, 4), 16);
  const b = parseInt(safe.slice(4, 6), 16);

  const nr = Math.round(r * (1 - ratio) + target[0] * ratio);
  const ng = Math.round(g * (1 - ratio) + target[1] * ratio);
  const nb = Math.round(b * (1 - ratio) + target[2] * ratio);

  return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function buildGradientFromHex(hex: string): string {
  const base = normalizeHex(hex);
  const light = mixHexWith(base, [255, 255, 255], 0.55);
  const dark = mixHexWith(base, [0, 0, 0], 0.22);
  return `linear-gradient(135deg, ${light} 0%, ${base} 55%, ${dark} 100%)`;
}

function applyThemeToDocument(theme: ThemeId, customColor: string): void {
  const root = document.documentElement;
  const customVars = [
    '--theme-primary',
    '--theme-primary-hover',
    '--theme-primary-soft',
    '--theme-gradient',
    '--theme-gradient-soft',
    '--theme-card-pink',
  ];

  if (theme === 'custom') {
    const base = normalizeHex(customColor);
    const hover = mixHexWith(base, [0, 0, 0], 0.16);
    const soft = mixHexWith(base, [255, 255, 255], 0.88);
    const cardTint = mixHexWith(base, [255, 255, 255], 0.92);
    const softTop = mixHexWith(base, [255, 255, 255], 0.95);

    root.setAttribute('data-cp-theme', 'rose-blossom');
    root.style.setProperty('--theme-primary', base);
    root.style.setProperty('--theme-primary-hover', hover);
    root.style.setProperty('--theme-primary-soft', soft);
    root.style.setProperty('--theme-gradient', buildGradientFromHex(base));
    root.style.setProperty(
      '--theme-gradient-soft',
      `linear-gradient(180deg, ${softTop} 0%, ${soft} 100%)`
    );
    root.style.setProperty('--theme-card-pink', cardTint);
  } else {
    for (const prop of customVars) {
      root.style.removeProperty(prop);
    }
    root.setAttribute('data-cp-theme', theme);
  }
}

// ============================================================================
// External Store Helpers
// ============================================================================

function isValidTheme(value: string | null): value is ThemeId {
  return (
    value === 'custom' || COSMETIK_THEMES.some((item) => item.id === value)
  );
}

function subscribeToTheme(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getClientThemeSnapshot(): ThemeId {
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return isValidTheme(stored) ? stored : DEFAULT_THEME;
}

function getClientColorSnapshot(): string {
  return normalizeHex(
    window.localStorage.getItem(CUSTOM_COLOR_STORAGE_KEY) ||
      DEFAULT_CUSTOM_COLOR
  );
}

function getServerThemeSnapshot(): ThemeId {
  return DEFAULT_THEME;
}

function getServerColorSnapshot(): string {
  return DEFAULT_CUSTOM_COLOR;
}

// ============================================================================
// Provider & Hook
// ============================================================================

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({
  children,
}: Readonly<ThemeProviderProps>): ReactElement {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot
  );

  const customColor = useSyncExternalStore(
    subscribeToTheme,
    getClientColorSnapshot,
    getServerColorSnapshot
  );

  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(
    DEFAULT_SITE_SETTINGS
  );

  const applyServerSettings = useCallback((next: PublicSiteSettings): void => {
    const merged = { ...DEFAULT_SITE_SETTINGS, ...next };
    setSiteSettings(merged);

    const safeColor = normalizeHex(merged.customColor);
    const safeTheme = isValidTheme(merged.themeId)
      ? merged.themeId
      : DEFAULT_THEME;

    window.localStorage.setItem(CUSTOM_COLOR_STORAGE_KEY, safeColor);
    window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    applyThemeToDocument(safeTheme, safeColor);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  // Sync theme & site settings from MongoDB on initial client load
  useEffect(() => {
    let isMounted = true;

    const loadGlobalSettings = async (): Promise<void> => {
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        const data = (await res.json()) as {
          success?: boolean;
          settings?: PublicSiteSettings;
        };

        if (isMounted && res.ok && data.success && data.settings) {
          applyServerSettings(data.settings);
        }
      } catch (err: unknown) {
        console.warn('Using default site settings:', err);
      }
    };

    loadGlobalSettings();
    return () => {
      isMounted = false;
    };
  }, [applyServerSettings]);

  useEffect(() => {
    applyThemeToDocument(theme, customColor);
  }, [theme, customColor]);

  const setTheme = (nextTheme: ThemeId): void => {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyThemeToDocument(nextTheme, customColor);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const setCustomColor = (hex: string): void => {
    const safeHex = normalizeHex(hex);
    window.localStorage.setItem(CUSTOM_COLOR_STORAGE_KEY, safeHex);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'custom');
    applyThemeToDocument('custom', safeHex);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <ThemeContext
      value={{
        theme,
        customColor,
        setTheme,
        setCustomColor,
        themes: COSMETIK_THEMES,
        siteSettings,
        applyServerSettings,
      }}
    >
      {children}
    </ThemeContext>
  );
}

export function useTheme(): ThemeContextValue {
  return use(ThemeContext);
}
