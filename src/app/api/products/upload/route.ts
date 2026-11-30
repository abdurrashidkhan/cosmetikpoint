import { createHash } from 'node:crypto';
import { connection, NextResponse, type NextRequest } from 'next/server';

// ============================================================================
// Constants & Helpers
// ============================================================================

const UPLOAD_FOLDER = 'cosmetikpoint/products';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary configuration missing in .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function createCloudinarySignature(
  folder: string,
  timestamp: number,
  apiSecret: string
): string {
  // Cloudinary requires parameters sorted alphabetically before appending apiSecret
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  return createHash('sha1').update(paramsToSign).digest('hex');
}

// ============================================================================
// GET /api/upload
// Returns a fresh short-lived signature for direct client-side upload
// (Supports both Images & large Videos without Vercel's 4.5MB body limit)
// ============================================================================

export async function GET(): Promise<NextResponse> {
  try {
    // Ensure Next.js 16 (cacheComponents: true) generates a fresh timestamp per request
    await connection();

    const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createCloudinarySignature(
      UPLOAD_FOLDER,
      timestamp,
      apiSecret
    );

    return NextResponse.json(
      {
        success: true,
        cloudName,
        apiKey,
        timestamp,
        folder: UPLOAD_FOLDER,
        signature,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to sign upload';
    console.error('Error in GET /api/upload:', message);

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST /api/upload
// Server-proxied upload using `/auto/upload` (supports image/* & video/*)
// Note: On Vercel Hobby/Pro serverless, keep POST body under 4.5MB; use GET signing for larger videos
// ============================================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();

    const incomingData = await request.formData();
    const file = incomingData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'No media file provided.' },
        { status: 400 }
      );
    }

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      return NextResponse.json(
        { success: false, error: 'Only image or video files are allowed.' },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          success: false,
          error: isVideo
            ? 'Video size must be 50MB or less.'
            : 'Image size must be 10MB or less.',
        },
        { status: 400 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createCloudinarySignature(
      UPLOAD_FOLDER,
      timestamp,
      apiSecret
    );

    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', file);
    cloudinaryFormData.append('api_key', apiKey);
    cloudinaryFormData.append('timestamp', String(timestamp));
    cloudinaryFormData.append('folder', UPLOAD_FOLDER);
    cloudinaryFormData.append('signature', signature);

    // `/auto/upload` automatically detects both image and video files
    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`,
      {
        method: 'POST',
        body: cloudinaryFormData,
      }
    );

    const result = (await uploadRes.json()) as {
      secure_url?: string;
      public_id?: string;
      resource_type?: 'image' | 'video' | 'raw';
      error?: { message?: string };
    };

    if (!uploadRes.ok || !result.secure_url) {
      return NextResponse.json(
        {
          success: false,
          error: result.error?.message || 'Cloudinary media upload failed.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Media upload failed';
    console.error('Error in POST /api/upload:', message);

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
