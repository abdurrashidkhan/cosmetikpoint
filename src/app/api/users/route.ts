import { getAdminAuth } from '@/lib/firebaseAdmin';
import connectMongodb from '@/lib/mongodb';
import ArchiveUser from '@/models/archiveUserSchema/archiveUserSchema';
import Users, { type UserRole } from '@/models/usersSchema';
import mongoose from 'mongoose';
import { connection, NextResponse, type NextRequest } from 'next/server';
const ALLOWED_ROLES: UserRole[] = ['user', 'customer', 'seller', 'moderator', 'admin'];

// ============================================================================
// GET /api/users — Fetch users with search, role filter & pagination
// ============================================================================

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await connection();
    await connectMongodb();

    const { searchParams } = request.nextUrl;
    const search = searchParams.get('search')?.trim() ?? '';
    const role = searchParams.get('role')?.trim() ?? '';
    const page = Math.max(1, Number(searchParams.get('page') ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? 15)));

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ displayName: regex }, { email: regex }, { userNumber: regex }];
    }

    if (role && role !== 'All' && ALLOWED_ROLES.includes(role as UserRole)) {
      filter.role = role;
    }

    const skip = (page - 1) * limit;

    const [users, totalCount] = await Promise.all([
      Users.find(filter)
        .select('-accessToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Users.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        success: true,
        users,
        totalCount,
        page,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch users';
    console.error('Error in GET /api/users:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ============================================================================
// PATCH /api/users — Update user profile details or role
// ============================================================================

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as {
      id?: string;
      displayName?: string;
      userNumber?: string;
      role?: UserRole;
      emailVerified?: boolean;
    };

    if (!body.id || !mongoose.isValidObjectId(body.id)) {
      return NextResponse.json({ success: false, error: 'Invalid user ID.' }, { status: 400 });
    }

    const updateFields: Record<string, unknown> = {};

    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      updateFields.displayName = body.displayName.trim();
    }

    if (typeof body.userNumber === 'string') {
      updateFields.userNumber = body.userNumber.trim();
    }

    if (body.role && ALLOWED_ROLES.includes(body.role)) {
      updateFields.role = body.role;
    }

    if (typeof body.emailVerified === 'boolean') {
      updateFields.emailVerified = body.emailVerified;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid update fields provided.' },
        { status: 400 },
      );
    }

    await connectMongodb();

    const updatedUser = await Users.findByIdAndUpdate(
      body.id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true },
    ).select('-accessToken');

    if (!updatedUser) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'User updated successfully.',
        user: updatedUser,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update user';
    console.error('Error in PATCH /api/users:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/users?id=...
// 1. Deletes user from Firebase Auth (so same Gmail can re-register later)
// 2. Archives user record into MongoDB `archive_user` collection
// 3. Removes user from active `users` collection
// ============================================================================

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

async function verifyPrivilegedCaller(request: NextRequest): Promise<{
  allowed: boolean;
  callerEmail?: string;
  callerRole?: UserRole;
  error?: string;
  status?: number;
}> {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return {
      allowed: false,
      error: 'Unauthorized: Missing authentication token.',
      status: 401,
    };
  }

  const decoded = await getAdminAuth().verifyIdToken(token);
  const callerEmail = decoded.email?.toLowerCase();

  if (!callerEmail) {
    return {
      allowed: false,
      error: 'Unauthorized: Invalid user token.',
      status: 401,
    };
  }

  const callerUser = await Users.findOne({ email: callerEmail }).select('role email').lean();

  if (!callerUser || !PRIVILEGED_ROLES.includes(callerUser.role)) {
    return {
      allowed: false,
      error: 'Forbidden: Only Admin, Developer, CEO, or Founder can perform this action.',
      status: 403,
    };
  }

  return { allowed: true, callerEmail, callerRole: callerUser.role };
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const id = request.nextUrl.searchParams.get('id');

    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: 'Invalid user ID.' }, { status: 400 });
    }

    await connectMongodb();

    // 1. Verify caller has Admin / Developer / CEO / Founder role
    const authCheck = await verifyPrivilegedCaller(request);
    if (!authCheck.allowed || !authCheck.callerEmail || !authCheck.callerRole) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status ?? 403 },
      );
    }

    const targetUser = await Users.findById(id);
    if (!targetUser) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    // 2. Prevent self-deletion
    if (targetUser.email.toLowerCase() === authCheck.callerEmail) {
      return NextResponse.json(
        {
          success: false,
          error: 'You cannot delete your own active account.',
        },
        { status: 400 },
      );
    }

    // 3. Enforce Role Hierarchy: lower role CANNOT delete a higher role
    if (ROLE_RANK[targetUser.role] > ROLE_RANK[authCheck.callerRole]) {
      return NextResponse.json(
        {
          success: false,
          error: `Forbidden: Your role (${authCheck.callerRole}) cannot delete a higher-role user (${targetUser.role}).`,
        },
        { status: 403 },
      );
    }

    // 4. Delete from Firebase Auth
    const adminAuth = getAdminAuth();
    try {
      const firebaseUser = await adminAuth.getUserByEmail(targetUser.email);
      await adminAuth.deleteUser(firebaseUser.uid);
    } catch (firebaseErr: unknown) {
      const code =
        typeof firebaseErr === 'object' && firebaseErr !== null && 'code' in firebaseErr
          ? String((firebaseErr as { code?: string }).code)
          : '';
      if (code !== 'auth/user-not-found') {
        throw firebaseErr;
      }
    }

    // 5. Archive user with deleter's exact email
    await ArchiveUser.create({
      originalUserId: targetUser._id,
      displayName: targetUser.displayName,
      userNumber: targetUser.userNumber ?? '',
      email: targetUser.email,
      emailVerified: targetUser.emailVerified,
      photoURL: targetUser.photoURL ?? '',
      role: targetUser.role,
      archivedAt: new Date(),
      deletedBy: authCheck.callerEmail,
      reason: `Deleted by ${authCheck.callerEmail}`,
    });

    await Users.findByIdAndDelete(id);

    return NextResponse.json(
      {
        success: true,
        message: 'User deleted from Firebase Auth and archived in archive_user.',
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete user';
    console.error('Error in DELETE /api/users:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
