import connectMongodb from '@/lib/mongodb';
import Product from '@/models/productsSchema';
import mongoose from 'mongoose';
import { connection, NextResponse, type NextRequest } from 'next/server';

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ============================================================================
// GET /api/products/[id] — Fetch single product by MongoDB ID
// ============================================================================

export async function GET(_request: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  try {
    await connection();
    const { id } = await params;

    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    await connectMongodb();
    const product = await Product.findById(id).lean();

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch product';
    console.error('Error in GET /api/products/[id]:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ============================================================================
// PUT /api/products/[id] — Update existing product in MongoDB
// ============================================================================

export async function PUT(request: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  try {
    const { id } = await params;

    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    await connectMongodb();

    // Never overwrite immutable _id or category ObjectId with invalid string
    const updatePayload = { ...body };
    delete updatePayload._id;

    if (
      typeof updatePayload.category === 'string' &&
      mongoose.isValidObjectId(updatePayload.category)
    ) {
      updatePayload.category = new mongoose.Types.ObjectId(updatePayload.category);
    } else {
      delete updatePayload.category;
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedProduct) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Product updated successfully',
        product: updatedProduct,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Another product already uses this SKU or ASIN.',
        },
        { status: 409 },
      );
    }

    const message = error instanceof Error ? error.message : 'Failed to update product';
    console.error('Error in PUT /api/products/[id]:', error);

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
