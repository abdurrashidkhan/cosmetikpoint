import mongoose from 'mongoose';
import { NextResponse, type NextRequest } from 'next/server';
import connectMongodb from '@/lib/mongodb';
import Product from '@/models/productsSchema';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    await connectMongodb();

    // Ensure `category` is always a valid ObjectId for productsSchema.ts
    const rawCategory = body.category;
    const categoryId =
      typeof rawCategory === 'string' && mongoose.isValidObjectId(rawCategory)
        ? new mongoose.Types.ObjectId(rawCategory)
        : new mongoose.Types.ObjectId();

    const createdProduct = await Product.create({
      ...body,
      category: categoryId,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Product added successfully',
        product: createdProduct,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    // Handle duplicate SKU / ASIN cleanly
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'A product with this SKU or ASIN already exists.',
        },
        { status: 409 }
      );
    }

    const message =
      error instanceof Error ? error.message : 'Failed to create product';
    console.error('Error in POST /api/products/add:', error);

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
