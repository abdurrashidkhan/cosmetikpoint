import connectMongodb from '@/lib/mongodb';
import Product, { type InventoryStatus } from '@/models/productsSchema';
import mongoose from 'mongoose';
import { connection, NextResponse, type NextRequest } from 'next/server';

// ============================================================================
// GET /api/products
// Fetches products from MongoDB with optional search, category, status & pagination
// ============================================================================

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await connection();
    await connectMongodb();

    const { searchParams } = request.nextUrl;
    const search = searchParams.get('search')?.trim() ?? '';
    const category = searchParams.get('category')?.trim() ?? '';
    const status = searchParams.get('status')?.trim() ?? '';
    const page = Math.max(1, Number(searchParams.get('page') ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? 20)));

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ title: regex }, { brand: regex }, { sku: regex }, { tags: regex }];
    }

    if (category && category !== 'All') {
      filter.subCategories = category;
    }

    if (status && status !== 'All') {
      filter.inventoryStatus = status;
    }

    const skip = (page - 1) * limit;

    const [products, totalCount] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        success: true,
        products,
        totalCount,
        page,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch products';
    console.error('Error in GET /api/products:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ============================================================================
// PATCH /api/products
// Quick-update stock or inventoryStatus from Admin Dashboard
// ============================================================================

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as {
      id?: string;
      inventoryStatus?: InventoryStatus;
      stock?: number;
    };

    if (!body.id || !mongoose.isValidObjectId(body.id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    await connectMongodb();

    const updateFields: Record<string, unknown> = {};
    if (body.inventoryStatus) {
      updateFields.inventoryStatus = body.inventoryStatus;
    }
    if (typeof body.stock === 'number' && Number.isFinite(body.stock)) {
      updateFields.stock = Math.max(0, body.stock);
    }

    const updated = await Product.findByIdAndUpdate(
      body.id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product: updated }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update product';
    console.error('Error in PATCH /api/products:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/products?id=...
// Removes a product from MongoDB
// ============================================================================

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const id = request.nextUrl.searchParams.get('id');

    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    await connectMongodb();

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Product deleted successfully.' },
      { status: 200 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    console.error('Error in DELETE /api/products:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
