'use client';

import type { FormEvent, ReactElement, ReactNode } from 'react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { AiOutlineUser } from 'react-icons/ai';
import { BiSearchAlt } from 'react-icons/bi';
import {
  FiGrid,
  FiLogOut,
  FiMenu,
  FiShoppingBag,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { auth } from '@/app/firebase.init';
import { useAuth } from '@/hooks/useAuth';
import TopBar from './TopBar';

// ============================================================================
// Types & Constants
// ============================================================================

interface CartItem {
  _id: string;
  title?: string;
  price: number;
  quantity: number;
  img?: string;
}

interface NavRoute {
  path: string;
  name: string;
}

const NAV_ROUTES: NavRoute[] = [
  { path: '/', name: 'Home' },
  { path: '/products', name: 'Products' },
  { path: '/new-arrivals', name: 'New Arrivals' },
  { path: '/today-deals', name: 'Today Deals' },
  { path: '/registry-gifting', name: 'Gift Sets' },
  { path: '/support', name: 'Support' },
];

const CART_STORAGE_KEY = 'cosmetikpoint-cart';
const CART_EVENT = 'cosmetikpoint-cart-change';

// ============================================================================
// External Store Helpers (Live Cart Sync + Client Mount Detection)
// ============================================================================

const emptySubscribe = (): (() => void) => () => {};
const EMPTY_CART: CartItem[] = [];
let cachedRawCart: string | null = null;
let cachedParsedCart: CartItem[] = EMPTY_CART;

function subscribeToCart(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot(): CartItem[] {
  const raw = window.localStorage.getItem(CART_STORAGE_KEY);
  if (raw === cachedRawCart) {
    return cachedParsedCart;
  }

  cachedRawCart = raw;
  if (!raw) {
    cachedParsedCart = EMPTY_CART;
    return cachedParsedCart;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    cachedParsedCart = Array.isArray(parsed)
      ? (parsed as CartItem[])
      : EMPTY_CART;
  } catch {
    cachedParsedCart = EMPTY_CART;
  }

  return cachedParsedCart;
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

// ============================================================================
// Component
// ============================================================================

export function Navbar(): ReactNode {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, error } = useAuth();

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cartItems = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [showCartMenu, setShowCartMenu] = useState<boolean>(false);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const cartRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      const target = event.target as Node;
      if (cartRef.current && !cartRef.current.contains(target)) {
        setShowCartMenu(false);
      }
      if (userRef.current && !userRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    };

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setShowCartMenu(false);
        setShowUserMenu(false);
        setShowSearch(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Hide storefront Navbar inside Admin Dashboard routes
  if (pathname?.startsWith('/authentication/dashboard')) {
    return null;
  }

  if (error) {
    console.error('Auth Error:', error.message);
  }

  const totalQuantity = cartItems.reduce(
    (sum, item) => sum + Math.max(item.quantity || 1, 1),
    0
  );

  const subtotal = cartItems.reduce(
    (sum, item) =>
      sum + Math.floor(item.price || 0) * Math.max(item.quantity || 1, 1),
    0
  );

  const handleLogout = async (): Promise<void> => {
    try {
      await signOut(auth);
      setShowUserMenu(false);
      setMobileMenuOpen(false);
      router.refresh();
    } catch (logoutError: unknown) {
      console.error('Logout Error:', logoutError);
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setShowSearch(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/products');
    }
  };

  return (
    <header className='fixed top-0 left-0 right-0 z-[9999] bg-surface/95 backdrop-blur-md border-b border-line shadow-xs font-sans'>
      {/* Top Contact / Info Bar */}
      <TopBar />

      <div className='container mx-auto px-4'>
        <div className='h-16 flex items-center justify-between gap-4'>
          {/* Left: Mobile Toggle + Brand Logo */}
          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label='Toggle navigation menu'
              aria-expanded={mobileMenuOpen}
              className='lg:hidden p-2 rounded-full border border-line bg-surface-muted text-ink hover:border-brand hover:text-brand transition cursor-pointer'
            >
              {mobileMenuOpen ? (
                <FiX className='text-lg' />
              ) : (
                <FiMenu className='text-lg' />
              )}
            </button>

            <Link
              href='/'
              className='flex items-center gap-2 group'
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className='h-9 w-9 rounded-xl bg-brand-gradient text-white font-display font-bold text-sm flex items-center justify-center shadow-xs'>
                CP
              </span>
              <span className='font-display text-lg sm:text-2xl font-bold text-brand tracking-tight group-hover:text-brand-hover transition-colors'>
                Cosmetik Point
              </span>
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
          <nav
            aria-label='Main store navigation'
            className='hidden lg:flex items-center gap-1'
          >
            {NAV_ROUTES.map((route) => {
              const isActive =
                route.path === '/'
                  ? pathname === '/'
                  : pathname === route.path ||
                    pathname?.startsWith(`${route.path}/`);

              return (
                <Link
                  key={route.path}
                  href={route.path}
                  className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-brand-soft text-brand'
                      : 'text-ink-muted hover:text-brand hover:bg-brand-soft/50'
                  }`}
                >
                  {route.name}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Live Shopping Bag & User Account */}
          <div className='flex items-center gap-2 sm:gap-3'>
            {/* Search Toggle */}
            <button
              type='button'
              aria-label='Toggle product search'
              onClick={() => {
                setShowSearch((prev) => !prev);
                setShowCartMenu(false);
                setShowUserMenu(false);
              }}
              className={`p-2.5 rounded-full border transition cursor-pointer ${
                showSearch
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-line bg-surface-muted text-ink hover:border-brand hover:text-brand'
              }`}
            >
              <BiSearchAlt className='text-lg' />
            </button>

            {/* Live Cart Dropdown */}
            <div className='relative' ref={cartRef}>
              <button
                type='button'
                aria-label='Shopping bag'
                aria-expanded={showCartMenu}
                onClick={() => {
                  setShowCartMenu((prev) => !prev);
                  setShowUserMenu(false);
                }}
                className='relative p-2.5 rounded-full border border-line bg-surface-muted text-ink hover:border-brand hover:text-brand transition cursor-pointer'
              >
                <FiShoppingBag className='text-lg' />
                <span className='absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-brand-foreground text-[10px] font-bold flex items-center justify-center shadow-xs'>
                  {totalQuantity}
                </span>
              </button>

              {showCartMenu && (
                <div className='absolute right-0 mt-3 w-64 rounded-3xl border border-line bg-surface p-4 shadow-xl z-50 space-y-3'>
                  <div className='flex items-center justify-between border-b border-line pb-2'>
                    <span className='font-display text-sm font-bold text-ink'>
                      Beauty Bag
                    </span>
                    <span className='text-xs font-semibold text-brand'>
                      {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className='flex items-center justify-between text-sm'>
                    <span className='text-ink-muted'>Subtotal</span>
                    <span className='font-bold text-ink'>
                      ৳ {subtotal.toLocaleString()}
                    </span>
                  </div>

                  <Link
                    href='/shopping/cart'
                    onClick={() => setShowCartMenu(false)}
                    className='block w-full text-center rounded-full bg-brand hover:bg-brand-hover text-brand-foreground py-2 text-xs font-bold transition'
                  >
                    View Shopping Bag
                  </Link>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className='relative' ref={userRef}>
              <button
                type='button'
                aria-label='Account menu'
                aria-expanded={showUserMenu}
                onClick={() => {
                  setShowUserMenu((prev) => !prev);
                  setShowCartMenu(false);
                }}
                className='h-10 w-10 rounded-full border border-line bg-surface-muted flex items-center justify-center overflow-hidden hover:border-brand transition cursor-pointer'
              >
                {!isMounted || loading ? (
                  <div className='w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin' />
                ) : user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    referrerPolicy='no-referrer'
                    alt={user.displayName || 'User Profile'}
                    className='w-full h-full object-cover'
                  />
                ) : (
                  <AiOutlineUser className='w-5 h-5 text-ink' />
                )}
              </button>

              {showUserMenu && (
                <div className='absolute right-0 mt-3 w-56 rounded-3xl border border-line bg-surface p-2 shadow-xl z-50 space-y-1'>
                  {isMounted && user && (
                    <div className='px-3 py-2 border-b border-line mb-1'>
                      <p className='text-xs font-bold text-ink truncate'>
                        {user.displayName || 'Cosmetik Point Member'}
                      </p>
                      <p className='text-[11px] text-ink-muted truncate'>
                        {user.email}
                      </p>
                    </div>
                  )}

                  <Link
                    href='/authentication/dashboard/profile'
                    onClick={() => setShowUserMenu(false)}
                    className='flex items-center gap-2.5 px-3 py-2 rounded-2xl text-sm text-ink hover:bg-brand-soft hover:text-brand transition'
                  >
                    <FiUser className='text-base' />
                    <span>Profile</span>
                  </Link>

                  <Link
                    href='/shopping/cart'
                    onClick={() => setShowUserMenu(false)}
                    className='flex items-center gap-2.5 px-3 py-2 rounded-2xl text-sm text-ink hover:bg-brand-soft hover:text-brand transition'
                  >
                    <FiShoppingBag className='text-base' />
                    <span>Shopping Bag ({totalQuantity})</span>
                  </Link>

                  <Link
                    href='/authentication/dashboard'
                    onClick={() => setShowUserMenu(false)}
                    className='flex items-center gap-2.5 px-3 py-2 rounded-2xl text-sm text-ink hover:bg-brand-soft hover:text-brand transition'
                  >
                    <FiGrid className='text-base' />
                    <span>Dashboard</span>
                  </Link>

                  <hr className='my-1 border-line' />

                  {isMounted && user ? (
                    <button
                      type='button'
                      onClick={handleLogout}
                      className='w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer text-left'
                    >
                      <FiLogOut className='text-base' />
                      <span>Log Out</span>
                    </button>
                  ) : (
                    <Link
                      href='/authentication/login'
                      onClick={() => setShowUserMenu(false)}
                      className='block text-center rounded-full bg-brand hover:bg-brand-hover text-brand-foreground py-2 text-xs font-bold transition'
                    >
                      Log In / Sign Up
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Pill Search Bar */}
      {showSearch && (
        <div className='border-t border-line bg-surface px-4 py-3 shadow-sm'>
          <form
            onSubmit={handleSearchSubmit}
            className='container mx-auto flex items-center gap-2 max-w-2xl'
          >
            <input
              type='search'
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search cosmetics, Korean skincare, matte lipsticks...'
              className='flex-1 rounded-full border border-line bg-surface-muted px-5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
            />
            <button
              type='submit'
              className='rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-6 py-2.5 text-sm font-semibold transition cursor-pointer shrink-0'
            >
              Search
            </button>
            <button
              type='button'
              aria-label='Close search'
              onClick={() => setShowSearch(false)}
              className='p-2.5 rounded-full text-ink-muted hover:text-brand cursor-pointer'
            >
              <FiX className='text-lg' />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label='Mobile navigation'
          className='lg:hidden border-t border-line bg-surface px-4 py-4 space-y-1 shadow-lg'
        >
          {NAV_ROUTES.map((route) => {
            const isActive =
              route.path === '/'
                ? pathname === '/'
                : pathname === route.path ||
                  pathname?.startsWith(`${route.path}/`);

            return (
              <Link
                key={route.path}
                href={route.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-brand-soft text-brand'
                    : 'text-ink-muted hover:bg-brand-soft/40 hover:text-brand'
                }`}
              >
                {route.name}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

export default Navbar;
