import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';
import { makeSafeId } from './utils';

export interface UploadProgressResult {
  url: string;
  path: string;
  size: number;
  contentType: string;
}

export async function uploadTenantMedia(
  brokerId: string,
  folder: 'images' | 'originals' | 'videos' | 'branding',
  file: File | Blob,
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<UploadProgressResult> {
  const safeExt = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || 'bin' : 'bin';
  const safePath = `tenants/${brokerId}/${folder}/${makeSafeId('m')}.${safeExt}`;
  const storageRef = ref(storage, safePath);
  const contentType = file.type || (folder === 'videos' ? 'video/mp4' : 'image/webp');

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
            ? 'Sem permissão no Firebase Storage. Ative o Storage ou informe uma URL HTTPS direta da mídia.'
            : err.message || 'Falha no envio da mídia.';
        reject(new Error(msg));
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve({ url, path: safePath, size: file.size, contentType });
      }
    );
  });
}
