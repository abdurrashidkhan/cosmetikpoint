import { getAdminAuth } from '@/lib/firebaseAdmin';
import connectMongodb from '@/lib/mongodb';
import SiteSettings, { type ISiteSettings } from '@/models/siteSettingsSchema/siteSettingsSchema';
import Users, { type UserRole } from '@/models/usersSchema';
import { connection, NextResponse, type NextRequest } from 'next/server';

const PRIVILEGED_ROLES: UserRole[] = ['admin', 'developer', 'ceo', 'founder'];

const DEFAULT_PUBLIC_SETTINGS: Omit<ISiteSettings, 'createdAt' | 'updatedAt'> = {
  key: 'default',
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

// ============================================================================
// GET /api/settings — Public endpoint for storefront & dashboard
// ============================================================================

export async function GET(): Promise<NextResponse> {
  try {
    await connection();
    await connectMongodb();

    const doc = await SiteSettings.findOne({ key: 'default' }).lean();

    return NextResponse.json(
      {
        success: true,
        settings: doc ?? DEFAULT_PUBLIC_SETTINGS,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error('Error in GET /api/settings:', error);
    // Return safe defaults if DB is unreachable so storefront stays online
    return NextResponse.json({ success: true, settings: DEFAULT_PUBLIC_SETTINGS }, { status: 200 });
  }
}

// ============================================================================
// PUT /api/settings — Save dashboard customizations (Privileged roles only)
// ============================================================================

export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing token.' },
        { status: 401 },
      );
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const callerEmail = decoded.email?.toLowerCase();

    if (!callerEmail) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid token.' },
        { status: 401 },
      );
    }

    await connectMongodb();

    const callerUser = await Users.findOne({ email: callerEmail }).select('role').lean();

    if (!callerUser || !PRIVILEGED_ROLES.includes(callerUser.role)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Forbidden: Only Admin, Developer, CEO, or Founder can update site settings.',
        },
        { status: 403 },
      );
    }

    const body = (await request.json()) as Partial<ISiteSettings>;
    const updatePayload: Partial<ISiteSettings> = {
      ...body,
      key: 'default',
      updatedBy: callerEmail,
    };

    const updated = await SiteSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: updatePayload },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).lean();

    return NextResponse.json(
      {
        success: true,
        message: 'Site settings saved to MongoDB.',
        settings: updated,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save site settings';
    console.error('Error in PUT /api/settings:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
