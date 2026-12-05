'use client';

import type { FormEvent, ReactElement } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/app/firebase.init';
import LoginWithFb from '@/Components/authentication/Facebbok/LoginWithFb';
import LoginWithGoogle from '@/Components/authentication/Google/LoginWithGoogle';
import Loading from '@/Components/Common/Loading';
import { useAuth } from '@/hooks/useAuth';

// ============================================================================
// Types & Constants
// ============================================================================

interface SignUpFieldErrors {
  userName?: string;
  userNumber?: string;
  userEmail?: string;
  password?: string;
}

const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

// Matches standard Bangladesh mobile numbers (e.g. 017XXXXXXXX or +88017XXXXXXXX)
const BD_PHONE_PATTERN = /^(?:\+?88)?01[3-9]\d{8}$/;

// ============================================================================
// Helper Functions
// ============================================================================

function getSignUpErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/email-already-in-use':
        return 'An account already exists with this email address.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 6 characters.';
      default:
        return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Account creation failed. Please try again.';
}

// ============================================================================
// Component
// ============================================================================

export default function SignUp(): ReactElement {
  const router = useRouter();
  const { user: currentUser, loading: authLoading } = useAuth();

  // Form field states
  const [userName, setUserName] = useState<string>('');
  const [userNumber, setUserNumber] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  // UI & feedback states
  const [fieldErrors, setFieldErrors] = useState<SignUpFieldErrors>({});
  const [authError, setAuthError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Redirect only if authenticated AND verified (wait while submitting signup)
  useEffect(() => {
    if (!authLoading && !submitting && currentUser) {
      const isPasswordProvider =
        currentUser.providerData[0]?.providerId === 'password';
      if (!isPasswordProvider || currentUser.emailVerified) {
        router.replace('/');
      }
    }
  }, [authLoading, submitting, currentUser, router]);

  const validateForm = (): boolean => {
    const errors: SignUpFieldErrors = {};
    const trimmedName = userName.trim();
    const trimmedPhone = userNumber.trim();
    const trimmedEmail = userEmail.trim();

    if (!trimmedName) {
      errors.userName = 'Name is required';
    } else if (trimmedName.length < 3) {
      errors.userName = 'Name must be at least 3 characters';
    }

    if (!trimmedPhone) {
      errors.userNumber = 'Mobile number is required';
    } else if (!BD_PHONE_PATTERN.test(trimmedPhone)) {
      errors.userNumber =
        'Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX)';
    }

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

  // Create Firebase account, send verification email, sync DB, then sign out
  const handleFormSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setAuthError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    const trimmedName = userName.trim();
    const trimmedPhone = userNumber.trim();
    const trimmedEmail = userEmail.trim().toLowerCase();

    setSubmitting(true);
    try {
      // 1. Create account in Firebase Auth
      const credential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );

      // 2. Save display name
      await updateProfile(credential.user, {
        displayName: trimmedName,
      });

      // 3. Send verification email to user's Gmail
      await sendEmailVerification(credential.user);

      // 4. Save user profile to MongoDB
      const userInfo = {
        displayName: trimmedName,
        userNumber: trimmedPhone,
        email: trimmedEmail,
        emailVerified: credential.user.emailVerified,
        photoURL: credential.user.photoURL ?? '',
        role: 'user',
      };

      try {
        const res = await fetch('/api/users/create-account', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userInfo),
        });

        if (!res.ok) {
          console.warn('Backend user sync returned status:', res.status);
        }
      } catch (dbError: unknown) {
        console.warn('Failed to insert user info:', dbError);
      }

      // 5. Sign out immediately so user cannot bypass email verification
      await signOut(auth);

      // 6. Clear form and show Gmail verification instructions
      setUserName('');
      setUserNumber('');
      setUserEmail('');
      setPassword('');
      setSuccessMessage(
        `Account created! We sent a verification link to ${trimmedEmail}. Please verify your Gmail first, then log in.`
      );
    } catch (error: unknown) {
      setAuthError(getSignUpErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || submitting) {
    return <Loading />;
  }

  return (
    <section className='font-sans'>
      <div className='container mx-auto bg-surface-muted px-2'>
        <div className='flex justify-center items-center min-h-screen pt-28 pb-10'>
          {/* Main Container */}
          <div className='bg-surface border border-line p-6 w-full max-w-sm rounded-3xl shadow-lg'>
            {/* Cosmetik Point Brand Heading */}
            <h1 className='text-center text-3xl font-bold font-display text-ink mb-2'>
              Cosmetik Point
            </h1>

            {/* Subtitle */}
            <p className='text-center text-ink-muted text-sm mb-5'>
              Create your account to shop authentic cosmetics &amp; skincare in
              Bangladesh.
            </p>

            {/* Social Login Buttons */}
            <div className='text-center flex items-center justify-center gap-5'>
              <LoginWithGoogle />
              <strong className='text-ink-muted'>||</strong>
              <LoginWithFb />
            </div>

            {/* Divider */}
            <div className='flex items-center my-4'>
              <div className='grow h-px bg-line' />
              <span className='text-ink-muted text-xs px-2'>OR</span>
              <div className='grow h-px bg-line' />
            </div>

            {/* Sign Up Form */}
            <form onSubmit={handleFormSubmit} className='space-y-3' noValidate>
              <div>
                <input
                  type='text'
                  name='userName'
                  autoComplete='name'
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder='Full Name'
                  className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
                />
                {fieldErrors.userName && (
                  <p className='text-red-500 text-xs mt-1'>
                    {fieldErrors.userName}
                  </p>
                )}
              </div>

              <div>
                <input
                  type='tel'
                  name='userNumber'
                  autoComplete='tel'
                  value={userNumber}
                  onChange={(e) => setUserNumber(e.target.value)}
                  placeholder='Mobile Number (e.g. 017XXXXXXXX)'
                  className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
                />
                {fieldErrors.userNumber && (
                  <p className='text-red-500 text-xs mt-1'>
                    {fieldErrors.userNumber}
                  </p>
                )}
              </div>

              <div>
                <input
                  type='email'
                  name='userEmail'
                  autoComplete='email'
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder='Email address'
                  className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
                />
                {fieldErrors.userEmail && (
                  <p className='text-red-500 text-xs mt-1'>
                    {fieldErrors.userEmail}
                  </p>
                )}
              </div>

              <div>
                <input
                  type='password'
                  name='password'
                  autoComplete='new-password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='Password'
                  className='block w-full px-3.5 py-2.5 border border-line rounded-2xl focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none bg-surface-muted text-ink text-sm'
                />
                {fieldErrors.password && (
                  <p className='text-red-500 text-xs mt-1'>
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Error Alert */}
              {authError && (
                <p
                  role='alert'
                  className='rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 text-center'
                >
                  {authError}
                </p>
              )}

              {/* Success Notice with Go to Login Link */}
              {successMessage && (
                <div
                  role='status'
                  className='rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 text-center space-y-2'
                >
                  <p className='font-medium'>{successMessage}</p>
                  <Link
                    href='/authentication/login'
                    className='inline-block rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-4 py-1.5 font-semibold transition'
                  >
                    Go to Login
                  </Link>
                </div>
              )}

              <button
                type='submit'
                disabled={submitting}
                className='w-full bg-brand hover:bg-brand-hover text-brand-foreground py-2.5 rounded-full font-semibold disabled:opacity-50 transition-all cursor-pointer'
              >
                Sign up
              </button>
            </form>

            {/* Terms and Policies */}
            <div>
              <p className='text-xs text-ink-muted text-center mt-4'>
                By creating an account with Cosmetik Point, your details are
                kept secure for order updates and delivery across Bangladesh.
              </p>
              <p className='text-xs text-ink-muted text-center mt-2'>
                By signing up, you agree to our{' '}
                <Link href='/terms' className='text-brand hover:underline'>
                  Terms
                </Link>
                ,{' '}
                <Link href='/privacy' className='text-brand hover:underline'>
                  Privacy Policy
                </Link>
                , and{' '}
                <Link href='/cookies' className='text-brand hover:underline'>
                  Cookies Policy
                </Link>
                .
              </p>
            </div>

            {/* Footer Section */}
            <div className='mt-6 text-center'>
              <p className='text-sm text-ink-muted'>
                Have an account?{' '}
                <Link
                  href='/authentication/login'
                  className='text-brand font-semibold hover:underline'
                >
                  Log in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
