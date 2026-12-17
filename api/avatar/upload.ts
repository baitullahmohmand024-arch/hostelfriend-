import { put } from '@vercel/blob';

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function sanitizeAvatarFilename(raw: string | null): string {
  const cleaned = (raw || `avatar_${Date.now()}.webp`)
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9._/-]/g, '_')
    .replace(/\.\.+/g, '.');
  const trimmed = cleaned.slice(0, 200) || `avatar_${Date.now()}.webp`;
  return trimmed.startsWith('avatars/') ? trimmed : `avatars/${trimmed}`;
}

function resolveAvatarContentType(headerValue: string | null, filename: string): string {
  const raw = (headerValue || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_AVATAR_TYPES.has(raw)) return raw;
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function getConfiguredBlobToken(): string | null {
  const token = (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
  if (!token.startsWith('vercel_blob_') || token.length < 24) return null;
  return token;
}

function isBlobAuthError(message: string): boolean {
  return /access denied|valid token|no token|unauthorized|forbidden|suspended/i.test(message);
}

export async function GET(): Promise<Response> {
  return Response.json({
    configured: Boolean(getConfiguredBlobToken()),
  });
}

export async function POST(request: Request): Promise<Response> {
  const blobToken = getConfiguredBlobToken();
  if (!blobToken) {
    return Response.json(
      {
        error: 'Vercel Blob storage token (BLOB_READ_WRITE_TOKEN) is not configured.',
        code: 'BLOB_NOT_CONFIGURED',
      },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const filename = sanitizeAvatarFilename(searchParams.get('filename'));
  const rawContentType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();

  if (rawContentType && rawContentType !== 'application/octet-stream' && !ALLOWED_AVATAR_TYPES.has(rawContentType)) {
    return Response.json(
      { error: 'Unsupported avatar format. Allowed types: JPEG, PNG, WebP.' },
      { status: 415 }
    );
  }

  if (!request.body) {
    return Response.json({ error: 'Request body is empty.' }, { status: 400 });
  }

  try {
    const contentType = resolveAvatarContentType(rawContentType, filename);
    const blob = await put(filename, request.body, {
      access: 'public',
      addRandomSuffix: true,
      contentType,
      token: blobToken,
    });

    return Response.json(blob);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Avatar upload failed.';
    if (isBlobAuthError(message)) {
      return Response.json(
        {
          error: 'Vercel Blob storage is unavailable due to an invalid or unauthorized token.',
          code: 'BLOB_ACCESS_DENIED',
        },
        { status: 503 }
      );
    }
    return Response.json({ error: message }, { status: 500 });
  }
}
