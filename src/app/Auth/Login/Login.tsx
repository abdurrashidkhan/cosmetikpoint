'use client';

import { auth } from '@/app/firebase.init';
import LoginWithFb from '@/Components/authentication/Facebbok/LoginWithFb';
import LoginWithGoogle from '@/Components/authentication/Google/LoginWithGoogle';
import Loading from '@/Components/Common/Loading';
import { useAuth } from '@/hooks/useAuth';
import { FirebaseError } from 'firebase/app';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { FormEvent, ReactElement } from 'react';
import { Suspense, useEffect, useState } from 'react';

// ============================================================================
// Types & Constants
// ============================================================================

interface LoginFieldErrors {
  userEmail?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

// ============================================================================
// Helper Functions
// ============================================================================

function getSafeRedirectPath(rawFrom: string | null): string {
  if (rawFrom && rawFrom.startsWith('/') && !rawFrom.startsWith('//')) {
    return rawFrom;
  }
  return '/';
}

function getLoginErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password. Please try again.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes and try again.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      default:
        return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Login failed. Please try again.';
}

// ============================================================================
// Inner Login Component
// ============================================================================

function LoginContent(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = getSafeRedirectPath(searchParams.get('from'));

  const { user: currentUser, loading: authLoading, error: authStateError } = useAuth();

  // Form & UI states
  const [userEmail, setUserEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [loginError, setLoginError] = useState<string>('');
  const [infoMessage, setInfoMessage] = useState<string>('');
  const [unverifiedUser, setUnverifiedUser] = useState<User | null>(null);
  const [resendingEmail, setResendingEmail] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Redirect ONLY if authenticated AND verified (or OAuth provider like Google/Facebook)
  useEffect(() => {
    if (!authLoading && !submitting && currentUser && !unverifiedUser) {
      const isPasswordProvider = currentUser.providerData[0]?.providerId === 'password';
      if (!isPasswordProvider || currentUser.emailVerified) {
        router.replace(redirectPath);
      }
    }
  }, [authLoading, submitting, currentUser, unverifiedUser, router, redirectPath]);

  const validateForm = (): boolean => {
    const errors: LoginFieldErrors = {};
    const trimmedEmail = userEmail.trim();

    if (!trimmedEmail) {
      errors.userEmail = 'Email is required';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.userEmail = 'Enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Sign in with email/password, block if email not verified yet
  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setLoginError('');
    setInfoMessage('');
    setUnverifiedUser(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, userEmail.trim(), password);

      const loggedInUser = credential.user;

      if (loggedInUser) {
        // Security Check: Require Gmail/Email verification before granting access
        if (!loggedInUser.emailVerified) {
          setUnverifiedUser(loggedInUser);
          setLoginError(
            'Your email is not verified yet. Please verify your email via Gmail before logging in.',
          );
          return;
        }

        // Sync verified user with MongoDB
        if (loggedInUser.email) {
          try {
            const res = await fetch('/api/users/create-account', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                displayName: loggedInUser.displayName ?? 'Cosmetik Point User',
                userNumber: loggedInUser.phoneNumber ?? '',
                email: loggedInUser.email.toLowerCase(),
                emailVerified: loggedInUser.emailVerified,
                photoURL: loggedInUser.photoURL ?? '',
              }),
            });

            if (!res.ok) {
              console.warn('Failed to sync login user to DB:', res.status);
            }
          } catch (dbError: unknown) {
            console.warn('Database sync error on login:', dbError);
          }
        }

        router.replace(redirectPath);
      }
    } catch (error: unknown) {
      setLoginError(getLoginErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Send a fresh verification email to the user's Gmail
  const handleResendVerification = async (): Promise<void> => {
    if (!unverifiedUser) return;

    setResendingEmail(true);
    setLoginError('');
    setInfoMessage('');

    try {
      await sendEmailVerification(unverifiedUser);
      const targetEmail = unverifiedUser.email;
      await signOut(auth);
      setUnverifiedUser(null);
      setInfoMessage(
        `Verification link sent to ${targetEmail}! Please check your Gmail (or Spam), verify your email, and then log in again.`,
      );
    } catch (error: unknown) {
      setLoginError(getLoginErrorMessage(error));
    } finally {
      setResendingEmail(false);
    }
  };

  if (authLoading || submitting) {
    return <Loading />;
  }

  const displayError = loginError || authStateError?.message || '';

  return (
    <div className='flex flex-col justify-center items-center min-h-screen pt-28 pb-10 px-4 bg-surface-muted text-ink font-sans'>
      {/* Main Container */}
      <div className='bg-surface border border-line p-6 w-full max-w-sm rounded-3xl shadow-lg'>
        {/* Cosmetik Point Brand Heading */}
        <h1 className='text-center text-3xl font-bold font-display text-ink mb-2'>
          Cosmetik Point
        </h1>
        <p className='text-center text-ink-muted text-sm mb-6'>
          Sign in to your beauty &amp; skincare account
        </p>

        {/* Login Form */}
        <form className='space-y-4' onSubmit={handleFormSubmit} noValidate>
          {/* Email Field */}
          <div>
            <input
              type='email'
              id='userEmail'
              name='userEmail'
              autoComplete='email'
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder='Email address'
              className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
            />
            {fieldErrors.userEmail && (
              <p className='text-red-500 text-xs mt-1'>{fieldErrors.userEmail}</p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <input
              type='password'
              id='password'
              name='password'
              autoComplete='current-password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='Password'
              className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
            />
            {fieldErrors.password && (
              <p className='text-red-500 text-xs mt-1'>{fieldErrors.password}</p>
            )}
          </div>

          {/* Unverified / Error Alert + Resend Verification Button */}
          {displayError && (
            <div
              role='alert'
              className='rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 text-center space-y-2'
            >
              <p>{displayError}</p>
              {unverifiedUser && (
                <button
                  type='button'
                  disabled={resendingEmail}
                  onClick={handleResendVerification}
                  className='inline-block rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-4 py-1.5 font-semibold transition cursor-pointer disabled:opacity-50'
                >
                  {resendingEmail ? 'Sending link...' : 'Resend Verification Email'}
                </button>
              )}
            </div>
          )}

          {/* Success Info Notice */}
          {infoMessage && (
            <p
              role='status'
              className='rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 text-center font-medium'
            >
              {infoMessage}
            </p>
          )}

          {/* Login Button */}
          <button
            type='submit'
            disabled={submitting}
            className='w-full bg-brand hover:bg-brand-hover text-brand-foreground py-2.5 rounded-full font-semibold focus:ring-2 focus:ring-brand/40 focus:outline-none disabled:opacity-50 transition-all cursor-pointer'
          >
            Log in
          </button>
        </form>

        {/* Divider */}
        <div className='flex items-center my-4'>
          <div className='grow h-px bg-line' />
          <span className='text-ink-muted text-xs px-2'>OR</span>
          <div className='grow h-px bg-line' />
        </div>

        {/* Social Login Buttons */}
        <div className='text-center flex items-center justify-center gap-5'>
          <LoginWithGoogle />
          <strong className='text-ink-muted'>||</strong>
          <LoginWithFb />
        </div>
      </div>

      {/* Sign-up & Forgot Password Links */}
      <div className='mt-6 text-center flex flex-col items-center gap-2'>
        <p className='text-sm text-ink-muted'>
          Don&apos;t have an account?{' '}
          <Link
            href='/authentication/create-account'
            className='text-brand font-semibold hover:underline'
          >
            Sign up
          </Link>
        </p>
        <Link href='/password/forget' className='text-sm text-brand cursor-pointer hover:underline'>
          Forgot password?
        </Link>
      </div>
    </div>
  );
}

// ============================================================================
// Exported Page Component
// ============================================================================

export default function Login(): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LoginContent />
    </Suspense>
  );
}
