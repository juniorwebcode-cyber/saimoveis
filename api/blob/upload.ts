import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import type { IncomingMessage, ServerResponse } from 'node:http';
import firebaseConfig from '../../firebase-applet-config.json';

const ALLOWED_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

const TENANT_PATH_RE = /^tenants\/([a-zA-Z0-9_-]{6,128})\/(images|originals|videos|branding)\/[a-zA-Z0-9._-]+$/;
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (payload: unknown) => VercelLikeResponse;
}

function sendJson(res: VercelLikeResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(statusCode);
    if (typeof next.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readRequestBody(req: VercelLikeRequest): Promise<HandleUploadBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as HandleUploadBody;
  }
  if (typeof req.body === 'string' && req.body.length > 0) {
    return JSON.parse(req.body) as HandleUploadBody;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(raw) as HandleUploadBody;
}

async function verifyFirebaseIdToken(
  authHeader: string | undefined
): Promise<{ uid: string; email?: string; emailVerified: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;

  const apiKey = process.env.FIREBASE_WEB_API_KEY || firebaseConfig.apiKey;
  if (!apiKey) return null;

  try {
    const resp = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Método não permitido.' });
    return;
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!blobToken) {
    sendJson(res, 503, { error: 'BLOB_READ_WRITE_TOKEN não configurado no servidor.' });
    return;
  }

  let body: HandleUploadBody;
  try {
    body = await readRequestBody(req);
  } catch {
    sendJson(res, 400, { error: 'Corpo JSON inválido.' });
    return;
  }

  try {
    const jsonResponse = await handleUpload({
      token: blobToken,
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;
        const verified = await verifyFirebaseIdToken(authHeader);
        if (!verified) {
          throw new Error('Autenticação obrigatória para enviar arquivos.');
        }

        if (pathname.includes('..') || pathname.startsWith('/')) {
          throw new Error('Caminho de arquivo inválido.');
        }

        const match = TENANT_PATH_RE.exec(pathname);
        if (!match) {
          throw new Error('Formato de diretório inválido para upload.');
        }

        const targetTenantUid = match[1];
        const isAdminUser =
          verified.uid === 'Sjd3F2meR3ZKF6uOdkVs84DBOAb2' ||
          (verified.emailVerified && verified.email?.toLowerCase() === 'suportelucassarmento@gmail.com');
        if (targetTenantUid !== verified.uid && !isAdminUser) {
          throw new Error('Sem permissão para enviar arquivos neste diretório.');
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            uid: verified.uid,
            folder: match[2],
          }),
        };
      },
      onUploadCompleted: async () => {
        // Upload URL is persisted directly by the client into Firestore.
      },
    });

    sendJson(res, 200, jsonResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao autorizar upload no Vercel Blob.';
    const statusCode =
      message.includes('Autenticação') ? 401 : message.includes('Sem permissão') ? 403 : 400;
    sendJson(res, statusCode, { error: message });
  }
}
