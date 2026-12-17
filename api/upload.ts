import { put } from '@vercel/blob';

function sanitizeBlobFilename(raw: string | null): string {
  const cleaned = (raw || `upload_${Date.now()}`)
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9._/-]/g, '_')
    .replace(/\.\.+/g, '.');
  return cleaned.slice(0, 200) || `upload_${Date.now()}`;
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
  const filename = sanitizeBlobFilename(searchParams.get('filename'));

  if (!request.body) {
    return Response.json({ error: 'Request body is empty.' }, { status: 400 });
  }

  try {
    const contentType = request.headers.get('content-type') || undefined;
    const blob = await put(filename, request.body, {
      access: 'public',
      addRandomSuffix: true,
      contentType,
      token: blobToken,
    });

    return Response.json(blob);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vercel Blob upload failed.';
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
