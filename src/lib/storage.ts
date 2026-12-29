import { upload as uploadToVercelBlob } from '@vercel/blob/client';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';
import { makeSafeId } from './utils';

export type MediaFolder = 'images' | 'originals' | 'videos' | 'branding' | 'avatars' | 'heroes';

export interface UploadProgressResult {
  url: string;
  path: string;
  size: number;
  contentType: string;
  provider: 'vercel-blob' | 'firebase-storage';
}

const FOLDER_MAP: Record<MediaFolder, 'images' | 'originals' | 'videos' | 'branding'> = {
  images: 'images',
  originals: 'originals',
  videos: 'videos',
  branding: 'branding',
  avatars: 'images',
  heroes: 'images',
};

function sanitizeExtension(fileName: string, contentType: string): string {
  const fromName = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  if (fromName && fromName.length <= 8) return fromName;
  if (contentType.includes('webp')) return 'webp';
  if (contentType.includes('png')) return 'png';
  if (contentType.includes('svg')) return 'svg';
  if (contentType.includes('mp4')) return 'mp4';
  if (contentType.includes('webm')) return 'webm';
  if (contentType.includes('quicktime')) return 'mov';
  return 'jpg';
}

function shouldFallbackToFirebase(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('blob_read_write_token') ||
    msg.includes('failed to fetch') ||
    msg.includes('404') ||
    msg.includes('503') ||
    msg.includes('not found') ||
    msg.includes('method not allowed') ||
    msg.includes('não configurado') ||
    msg.includes('unexpected token')
  );
}

export async function uploadTenantMedia(
  brokerId: string,
  folder: MediaFolder,
  file: File | Blob,
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<UploadProgressResult> {
  const contentType = file.type || (folder === 'videos' ? 'video/mp4' : 'image/webp');
  const safeExt = sanitizeExtension(fileName, contentType);
  const mappedFolder = FOLDER_MAP[folder] || 'images';
  const safeOwner = brokerId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safePath = `tenants/${safeOwner}/${mappedFolder}/${makeSafeId('m')}.${safeExt}`;

  // 1. Primary: Direct browser -> Vercel Blob client upload (supports videos > 4.5 MB cleanly)
  const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : '';
  if (idToken) {
    try {
      const blob = await uploadToVercelBlob(safePath, file, {
        access: 'public',
        handleUploadUrl: '/api/blob/upload',
        contentType,
        multipart: file.size > 4.5 * 1024 * 1024,
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        onUploadProgress: (evt) => {
          onProgress?.(Math.min(100, Math.round(evt.percentage)));
        },
      });
      onProgress?.(100);
      return {
        url: blob.url,
        path: blob.pathname,
        size: file.size,
        contentType: blob.contentType || contentType,
        provider: 'vercel-blob',
      };
    } catch (err) {
      if (!shouldFallbackToFirebase(err)) {
        throw err instanceof Error ? err : new Error('Falha no upload para o Vercel Blob.');
      }
      // Fall through silently to Firebase Storage when running in static preview without /api/blob/upload
    }
  }

  // 2. Fallback: Firebase Storage (used only if /api/blob/upload is unavailable in static preview)
  const storageRef = ref(storage, safePath);
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType });
    task.on(
      'state_changed',
      (snap) => {
        const pct = snap.totalBytes > 0 ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100) : 0;
        onProgress?.(pct);
      },
      (err) => {
        const msg =
          err.code === 'storage/unauthorized'
            ? 'Configure BLOB_READ_WRITE_TOKEN na Vercel (para Vercel Blob) ou ative o Firebase Storage. Você também pode informar uma URL HTTPS direta.'
            : err.message || 'Falha no envio da mídia.';
        reject(new Error(msg));
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve({ url, path: safePath, size: file.size, contentType, provider: 'firebase-storage' });
      }
    );
  });
}
