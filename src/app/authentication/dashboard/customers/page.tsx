'use client';

import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import Loading from '@/Components/Common/Loading';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/models/usersSchema';
import type { FormEvent, ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiCalendar,
  FiCheckCircle,
  FiEdit2,
  FiEye,
  FiMail,
  FiPhone,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiTrash2,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import Swal from 'sweetalert2';

// ============================================================================
// Types & Constants
// ============================================================================

interface DashboardUserItem {
  _id: string;
  displayName: string;
  userNumber?: string;
  email: string;
  emailVerified: boolean;
  photoURL?: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

const ROLE_OPTIONS: UserRole[] = [
  'user',
  'customer',
  'seller',
  'moderator',
  'admin',
  'developer',
  'ceo',
  'founder',
];

const PRIVILEGED_ROLES: UserRole[] = ['admin', 'developer', 'ceo', 'founder'];

const ROLE_RANK: Record<UserRole, number> = {
  user: 1,
  customer: 1,
  seller: 2,
  moderator: 3,
  admin: 4,
  developer: 5,
  ceo: 6,
  founder: 7,
};

const ROLE_FILTERS: Array<'All' | UserRole> = ['All', ...ROLE_OPTIONS];

function getThemeAlertColors(): {
  brandColor: string;
  surfaceColor: string;
  textColor: string;
} {
  const styles = getComputedStyle(document.documentElement);
  return {
    brandColor: styles.getPropertyValue('--theme-primary').trim() || '#ec6c86',
    surfaceColor:
      styles.getPropertyValue('--theme-surface').trim() || '#ffffff',
    textColor: styles.getPropertyValue('--theme-text').trim() || '#1f1f24',
  };
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.trim().slice(0, 2) || 'CP').toUpperCase();
}

function formatDateLabel(dateStr?: string): string {
  if (!dateStr) return 'N/A';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'N/A';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ============================================================================
// Component
// ============================================================================

export default function CustomersPage(): ReactElement {
  const { user: currentFirebaseUser } = useAuth();

  const [users, setUsers] = useState<DashboardUserItem[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busyId, setBusyId] = useState<string>('');

  // Search, Role Filter & Pagination
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Single Customer View Popup Modal
  const [viewingUser, setViewingUser] = useState<DashboardUserItem | null>(
    null
  );

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<DashboardUserItem | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editRole, setEditRole] = useState<UserRole>('user');
  const [editVerified, setEditVerified] = useState<boolean>(false);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // Fetch current logged-in user's MongoDB role
  useEffect(() => {
    let isMounted = true;

    const loadCurrentRole = async (): Promise<void> => {
      if (!currentFirebaseUser?.email) return;
      try {
        const res = await fetch(
          `/api/users?email=${encodeURIComponent(currentFirebaseUser.email)}`,
          { cache: 'no-store' }
        );
        const data = (await res.json()) as {
          success?: boolean;
          user?: DashboardUserItem | null;
        };
        if (isMounted && data.success && data.user) {
          setCurrentUserRole(data.user.role);
        }
      } catch (err: unknown) {
        console.warn('Could not load current user role:', err);
      }
    };

    loadCurrentRole();
    return () => {
      isMounted = false;
    };
  }, [currentFirebaseUser?.email]);

  const fetchUsers = useCallback(async (): Promise<void> => {
    setErrorMessage('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (searchQuery) params.set('search', searchQuery);
      if (roleFilter !== 'All') params.set('role', roleFilter);

      const res = await fetch(`/api/users?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        success?: boolean;
        users?: DashboardUserItem[];
        totalCount?: number;
        totalPages?: number;
        error?: string;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load users.');
      }

      setUsers(data.users ?? []);
      setTotalCount(data.totalCount ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not load users.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Close View / Edit modals on Escape key
  useEffect(() => {
    if (!viewingUser && !editingUser) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setViewingUser(null);
        setEditingUser(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingUser, editingUser]);

  // Only Admin, Developer, CEO, or Founder can delete users or change roles
  const canManageRolesAndDelete =
    currentUserRole !== null && PRIVILEGED_ROLES.includes(currentUserRole);

  // Open Edit Modal pre-filled with selected user data
  const openEditModal = (targetUser: DashboardUserItem): void => {
    setEditingUser(targetUser);
    setEditName(targetUser.displayName || '');
    setEditPhone(targetUser.userNumber || '');
    setEditRole(targetUser.role || 'user');
    setEditVerified(Boolean(targetUser.emailVerified));
  };

  // Submit User Update (`PATCH /api/users`)
  const handleUpdateUser = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    if (!editingUser) return;

    const trimmedName = editName.trim();
    if (!trimmedName) return;

    const { brandColor, surfaceColor, textColor } = getThemeAlertColors();
    setSavingEdit(true);

    try {
      const idToken = currentFirebaseUser
        ? await currentFirebaseUser.getIdToken()
        : '';

      const payload: Record<string, unknown> = {
        id: editingUser._id,
        displayName: trimmedName,
        userNumber: editPhone.trim(),
        emailVerified: editVerified,
      };

      if (canManageRolesAndDelete && editRole !== editingUser.role) {
        payload.role = editRole;
      }

      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        success?: boolean;
        user?: DashboardUserItem;
        error?: string;
      };

      if (!res.ok || !data.success || !data.user) {
        throw new Error(data.error || 'Failed to update user.');
      }

      const updated = data.user;
      setUsers((prev) =>
        prev.map((u) => (u._id === updated._id ? updated : u))
      );
      setEditingUser(null);

      await Swal.fire({
        title: 'Updated!',
        text: `${updated.displayName}'s account has been updated.`,
        icon: 'success',
        iconColor: brandColor,
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } catch (error: unknown) {
      await Swal.fire({
        title: 'Update Failed',
        text: error instanceof Error ? error.message : 'Could not update user.',
        icon: 'error',
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete User (`DELETE /api/users` — Higher roles protected by ROLE_RANK)
  const handleDeleteUser = async (
    targetUser: DashboardUserItem
  ): Promise<void> => {
    const { brandColor, surfaceColor, textColor } = getThemeAlertColors();

    if (!canManageRolesAndDelete || !currentUserRole) {
      await Swal.fire({
        title: 'Permission Denied',
        text: 'Only Admin, Developer, CEO, or Founder can delete users.',
        icon: 'error',
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
      return;
    }

    if (ROLE_RANK[targetUser.role] > ROLE_RANK[currentUserRole]) {
      await Swal.fire({
        title: 'Permission Denied',
        text: `Your role (${currentUserRole}) cannot delete a higher-role user (${targetUser.role}).`,
        icon: 'error',
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
      return;
    }

    if (
      currentFirebaseUser?.email &&
      targetUser.email.toLowerCase() ===
        currentFirebaseUser.email.toLowerCase()
    ) {
      await Swal.fire({
        title: 'Action Blocked',
        text: 'You cannot delete your own currently logged-in account.',
        icon: 'info',
        iconColor: brandColor,
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Deleting "${targetUser.displayName}" (${targetUser.email}) removes their Firebase login and archives their record in archive_user.`,
      icon: 'warning',
      iconColor: brandColor,
      background: surfaceColor,
      color: textColor,
      showCancelButton: true,
      confirmButtonColor: brandColor,
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete & archive!',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    setBusyId(targetUser._id);
    setErrorMessage('');

    try {
      const idToken = currentFirebaseUser
        ? await currentFirebaseUser.getIdToken()
        : '';

      const res = await fetch(
        `/api/users?id=${encodeURIComponent(targetUser._id)}`,
        {
          method: 'DELETE',
          headers: {
            ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
          },
        }
      );
      const data = (await res.json()) as { success?: boolean; error?: string };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete user.');
      }

      setUsers((prev) => prev.filter((u) => u._id !== targetUser._id));
      setTotalCount((c) => Math.max(0, c - 1));

      await Swal.fire({
        title: 'Deleted & Archived!',
        text: `${targetUser.displayName} was removed from Firebase & archived in archive_user.`,
        icon: 'success',
        iconColor: brandColor,
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Could not delete user.';
      setErrorMessage(message);

      await Swal.fire({
        title: 'Delete Failed',
        text: message,
        icon: 'error',
        background: surfaceColor,
        color: textColor,
        confirmButtonColor: brandColor,
      });
    } finally {
      setBusyId('');
    }
  };

  const privilegedCount = users.filter((u) =>
    PRIVILEGED_ROLES.includes(u.role)
  ).length;
  const verifiedCount = users.filter((u) => u.emailVerified).length;

  return (
    <AdminCheck>
      <section className='max-w-7xl mx-auto font-sans pb-12 space-y-6'>
        {/* Top Header */}
        <div className='rounded-3xl border border-line bg-brand-soft/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div>
            <span className='inline-block rounded-full bg-brand px-3 py-0.5 text-[11px] font-bold text-brand-foreground uppercase tracking-wider mb-1'>
              User Directory
            </span>
            <h1 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
              Customers &amp; Team Accounts
            </h1>
            <p className='text-sm text-ink-muted mt-0.5'>
              View customer details, update profiles, and manage access (Your
              role:{' '}
              <strong className='text-brand capitalize'>
                {currentUserRole || 'Checking...'}
              </strong>
              ).
            </p>
          </div>

          <button
            type='button'
            onClick={() => {
              setLoading(true);
              fetchUsers();
            }}
            aria-label='Refresh users list'
            className='inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand transition cursor-pointer shrink-0'
          >
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
            Refresh List
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div className='rounded-2xl border border-line bg-card-pink/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Total Registered Users
            </p>
            <p className='font-display text-2xl font-bold text-ink mt-1'>
              {totalCount}
            </p>
          </div>
          <div className='rounded-2xl border border-line bg-card-mint/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Verified Emails (Page)
            </p>
            <p className='font-display text-2xl font-bold text-emerald-700 mt-1'>
              {verifiedCount}
            </p>
          </div>
          <div className='rounded-2xl border border-line bg-card-lavender/60 p-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Leadership / Admins (Page)
            </p>
            <p className='font-display text-2xl font-bold text-brand mt-1'>
              {privilegedCount}
            </p>
          </div>
        </div>

        {/* Search & Role Filter */}
        <div className='rounded-2xl border border-line bg-surface p-4 shadow-xs flex flex-col md:flex-row gap-3'>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearchQuery(searchInput.trim());
            }}
            className='flex-1 flex gap-2'
          >
            <div className='relative flex-1'>
              <FiSearch className='absolute left-3.5 top-3 text-ink-muted' />
              <input
                type='search'
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder='Search by name, email, or mobile number...'
                className='w-full rounded-full border border-line bg-surface-muted pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30'
              />
            </div>
            <button
              type='submit'
              className='rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-5 py-2 text-xs font-semibold transition cursor-pointer'
            >
              Search
            </button>
          </form>

          <select
            aria-label='Filter by role'
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value as 'All' | UserRole);
            }}
            className='rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/30 capitalize'
          >
            {ROLE_FILTERS.map((role) => (
              <option key={role} value={role}>
                Role: {role}
              </option>
            ))}
          </select>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role='alert'
            className='rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2'
          >
            <FiAlertCircle className='shrink-0' />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading or Users Table */}
        {loading ? (
          <Loading message='Loading Cosmetik Point users...' />
        ) : users.length === 0 ? (
          <div className='rounded-3xl border border-line bg-surface p-12 text-center'>
            <FiUsers className='mx-auto text-4xl text-brand mb-3 opacity-80' />
            <h2 className='font-display text-xl font-bold text-ink'>
              No users found
            </h2>
            <p className='text-sm text-ink-muted mt-1'>
              Try clearing your search or role filter to view all registered
              users.
            </p>
          </div>
        ) : (
          <div className='rounded-2xl border border-line bg-surface shadow-xs overflow-hidden'>
            <div className='overflow-x-auto'>
              <table className='w-full text-left border-collapse'>
                <thead>
                  <tr className='border-b border-line bg-surface-muted text-[11px] font-bold uppercase tracking-wider text-ink-muted'>
                    <th className='py-3.5 px-4'>User</th>
                    <th className='py-3.5 px-4'>Phone</th>
                    <th className='py-3.5 px-4'>Verified</th>
                    <th className='py-3.5 px-4'>Role</th>
                    <th className='py-3.5 px-4 text-right'>Actions</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-line text-sm'>
                  {users.map((item) => {
                    const isBusy = busyId === item._id;
                    const isSelf =
                      Boolean(currentFirebaseUser?.email) &&
                      item.email.toLowerCase() ===
                        currentFirebaseUser?.email?.toLowerCase();

                    return (
                      <tr
                        key={item._id}
                        className='hover:bg-brand-soft/25 transition-colors'
                      >
                        {/* Avatar, Name & Email */}
                        <td className='py-3.5 px-4'>
                          <div className='flex items-center gap-3 min-w-[220px]'>
                            {item.photoURL ? (
                              <img
                                src={item.photoURL}
                                referrerPolicy='no-referrer'
                                alt={item.displayName}
                                className='h-10 w-10 rounded-full object-cover border border-line shrink-0'
                              />
                            ) : (
                              <div className='h-10 w-10 rounded-full bg-brand-soft text-brand font-display font-bold text-sm flex items-center justify-center border border-line shrink-0'>
                                {getUserInitials(item.displayName)}
                              </div>
                            )}

                            <div className='min-w-0'>
                              <p className='font-semibold text-ink truncate max-w-[220px]'>
                                {item.displayName}
                                {isSelf && (
                                  <span className='ml-1.5 text-[10px] font-bold text-brand'>
                                    (You)
                                  </span>
                                )}
                              </p>
                              <p className='text-xs text-ink-muted truncate max-w-[240px]'>
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td className='py-3.5 px-4 whitespace-nowrap text-xs text-ink'>
                          {item.userNumber || '—'}
                        </td>

                        {/* Verified Badge */}
                        <td className='py-3.5 px-4 whitespace-nowrap'>
                          {item.emailVerified ? (
                            <span className='inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-semibold'>
                              <FiCheckCircle /> Verified
                            </span>
                          ) : (
                            <span className='inline-flex items-center rounded-full bg-surface-muted border border-line text-ink-muted px-2.5 py-0.5 text-xs font-medium'>
                              Unverified
                            </span>
                          )}
                        </td>

                        {/* Role Pill */}
                        <td className='py-3.5 px-4 whitespace-nowrap'>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              PRIVILEGED_ROLES.includes(item.role)
                                ? 'bg-brand text-brand-foreground'
                                : 'bg-brand-soft text-brand'
                            }`}
                          >
                            {PRIVILEGED_ROLES.includes(item.role) && (
                              <FiShield className='text-xs' />
                            )}
                            {item.role}
                          </span>
                        </td>

                        {/* Actions: View Popup, Update, Delete */}
                        <td className='py-3.5 px-4 whitespace-nowrap text-right'>
                          <div className='inline-flex items-center gap-2'>
                            <button
                              type='button'
                              onClick={() => setViewingUser(item)}
                              title='View customer details'
                              aria-label={`View ${item.displayName}`}
                              className='p-2 rounded-full border border-line bg-surface-muted text-ink hover:border-brand hover:text-brand transition cursor-pointer'
                            >
                              <FiEye />
                            </button>

                            <button
                              type='button'
                              disabled={isBusy}
                              onClick={() => openEditModal(item)}
                              title='Update user'
                              aria-label={`Update ${item.displayName}`}
                              className='inline-flex items-center gap-1 rounded-full border border-line bg-brand-soft/60 text-brand hover:bg-brand hover:text-brand-foreground px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50'
                            >
                              <FiEdit2 /> Update
                            </button>

                            {canManageRolesAndDelete &&
                              currentUserRole !== null &&
                              ROLE_RANK[item.role] <=
                                ROLE_RANK[currentUserRole] && (
                                <button
                                  type='button'
                                  disabled={isBusy || isSelf}
                                  onClick={() => handleDeleteUser(item)}
                                  title={
                                    isSelf
                                      ? 'Cannot delete your active account'
                                      : 'Delete & archive user'
                                  }
                                  aria-label={`Delete ${item.displayName}`}
                                  className='p-2 rounded-full border border-line text-ink-muted hover:border-red-300 hover:text-red-600 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                                >
                                  <FiTrash2 />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className='border-t border-line px-4 py-3 flex items-center justify-between text-xs text-ink-muted'>
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className='flex gap-2'>
                  <button
                    type='button'
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className='rounded-full border border-line px-3.5 py-1.5 font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    Previous
                  </button>
                  <button
                    type='button'
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className='rounded-full border border-line px-3.5 py-1.5 font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Single Customer View Popup Modal */}
        {viewingUser && (
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='view-user-title'
            className='fixed inset-0 z-[999] flex items-center justify-center p-4'
          >
            <button
              type='button'
              aria-label='Close customer details backdrop'
              onClick={() => setViewingUser(null)}
              className='fixed inset-0 bg-black/45 backdrop-blur-[2px] cursor-pointer'
            />

            <div className='relative z-10 w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-2xl space-y-5'>
              <div className='flex items-start justify-between border-b border-line pb-4'>
                <div className='flex items-center gap-3'>
                  {viewingUser.photoURL ? (
                    <img
                      src={viewingUser.photoURL}
                      referrerPolicy='no-referrer'
                      alt={viewingUser.displayName}
                      className='h-14 w-14 rounded-full object-cover border-2 border-brand/30 shrink-0'
                    />
                  ) : (
                    <div className='h-14 w-14 rounded-full bg-brand-gradient text-white font-display font-bold text-lg flex items-center justify-center shrink-0'>
                      {getUserInitials(viewingUser.displayName)}
                    </div>
                  )}
                  <div>
                    <h2
                      id='view-user-title'
                      className='font-display text-xl font-bold text-ink'
                    >
                      {viewingUser.displayName}
                    </h2>
                    <span className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-2.5 py-0.5 text-xs font-semibold capitalize mt-1'>
                      <FiShield className='text-[11px]' /> {viewingUser.role}
                    </span>
                  </div>
                </div>

                <button
                  type='button'
                  aria-label='Close customer details'
                  onClick={() => setViewingUser(null)}
                  className='p-2 rounded-full bg-surface-muted text-ink-muted hover:text-brand cursor-pointer'
                >
                  <FiX />
                </button>
              </div>

              <div className='space-y-3 text-sm'>
                <div className='rounded-2xl bg-card-pink/60 border border-line p-3 flex items-center gap-3'>
                  <FiMail className='text-brand text-lg shrink-0' />
                  <div className='min-w-0'>
                    <p className='text-[11px] font-semibold uppercase text-ink-muted'>
                      Email Address
                    </p>
                    <p className='font-medium text-ink break-all'>
                      {viewingUser.email}
                    </p>
                  </div>
                </div>

                <div className='rounded-2xl bg-card-mint/60 border border-line p-3 flex items-center gap-3'>
                  <FiPhone className='text-brand text-lg shrink-0' />
                  <div>
                    <p className='text-[11px] font-semibold uppercase text-ink-muted'>
                      Mobile Number
                    </p>
                    <p className='font-medium text-ink'>
                      {viewingUser.userNumber || 'Not provided'}
                    </p>
                  </div>
                </div>

                <div className='grid grid-cols-2 gap-3'>
                  <div className='rounded-2xl bg-surface-muted border border-line p-3'>
                    <p className='text-[11px] font-semibold uppercase text-ink-muted'>
                      Verification
                    </p>
                    <p
                      className={`font-semibold mt-0.5 ${
                        viewingUser.emailVerified
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {viewingUser.emailVerified ? 'Verified' : 'Unverified'}
                    </p>
                  </div>

                  <div className='rounded-2xl bg-surface-muted border border-line p-3'>
                    <p className='text-[11px] font-semibold uppercase text-ink-muted flex items-center gap-1'>
                      <FiCalendar /> Joined
                    </p>
                    <p className='font-semibold text-ink mt-0.5'>
                      {formatDateLabel(viewingUser.createdAt)}
                    </p>
                  </div>
                </div>

                <div className='rounded-2xl bg-surface-muted border border-line px-3 py-2 text-xs text-ink-muted'>
                  <span className='font-semibold'>User ID:</span>{' '}
                  <span className='font-mono'>{viewingUser._id}</span>
                </div>
              </div>

              <div className='flex justify-end pt-2'>
                <button
                  type='button'
                  onClick={() => setViewingUser(null)}
                  className='rounded-full bg-brand hover:bg-brand-hover text-brand-foreground px-6 py-2 text-sm font-semibold transition cursor-pointer'
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit / Update User Modal */}
        {editingUser && (
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='edit-user-title'
            className='fixed inset-0 z-[999] flex items-center justify-center p-4'
          >
            <button
              type='button'
              aria-label='Close edit modal'
              onClick={() => setEditingUser(null)}
              className='fixed inset-0 bg-black/45 backdrop-blur-[2px] cursor-pointer'
            />

            <div className='relative z-10 w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-2xl space-y-5'>
              <div className='flex items-center justify-between border-b border-line pb-3'>
                <div>
                  <h2
                    id='edit-user-title'
                    className='font-display text-xl font-bold text-ink'
                  >
                    Update User Account
                  </h2>
                  <p className='text-xs text-ink-muted'>{editingUser.email}</p>
                </div>
                <button
                  type='button'
                  aria-label='Close'
                  onClick={() => setEditingUser(null)}
                  className='p-2 rounded-full bg-surface-muted text-ink-muted hover:text-brand cursor-pointer'
                >
                  <FiX />
                </button>
              </div>

              <form onSubmit={handleUpdateUser} className='space-y-4'>
                <div>
                  <label
                    htmlFor='edit-display-name'
                    className='block text-xs font-semibold uppercase tracking-wide text-ink-muted'
                  >
                    Full Name *
                  </label>
                  <input
                    id='edit-display-name'
                    type='text'
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className='mt-1.5 w-full rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30'
                  />
                </div>

                <div>
                  <label
                    htmlFor='edit-phone'
                    className='block text-xs font-semibold uppercase tracking-wide text-ink-muted'
                  >
                    Mobile Number (BD)
                  </label>
                  <input
                    id='edit-phone'
                    type='tel'
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder='017XXXXXXXX'
                    className='mt-1.5 w-full rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30'
                  />
                </div>

                <div>
                  <label
                    htmlFor='edit-role'
                    className='block text-xs font-semibold uppercase tracking-wide text-ink-muted'
                  >
                    User Role
                  </label>
                  <select
                    id='edit-role'
                    disabled={!canManageRolesAndDelete}
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className='mt-1.5 w-full rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink capitalize focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60 disabled:cursor-not-allowed'
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  {!canManageRolesAndDelete && (
                    <p className='text-[11px] text-amber-700 mt-1'>
                      Only Admin, Developer, CEO, or Founder can change user
                      roles.
                    </p>
                  )}
                </div>

                <label className='flex items-center gap-2.5 text-sm font-medium text-ink cursor-pointer pt-1'>
                  <input
                    type='checkbox'
                    checked={editVerified}
                    onChange={(e) => setEditVerified(e.target.checked)}
                    className='h-4 w-4 accent-brand rounded'
                  />
                  Mark Email as Verified
                </label>

                <div className='flex items-center justify-end gap-3 pt-3 border-t border-line'>
                  <button
                    type='button'
                    onClick={() => setEditingUser(null)}
                    className='rounded-full border border-line bg-surface-muted px-5 py-2 text-sm font-semibold text-ink hover:bg-surface cursor-pointer'
                  >
                    Cancel
                  </button>
                  <button
                    type='submit'
                    disabled={savingEdit}
                    className='rounded-full bg-brand hover:bg-brand-hover disabled:opacity-50 px-6 py-2 text-sm font-semibold text-brand-foreground shadow-sm transition cursor-pointer'
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    </AdminCheck>
  );
}
