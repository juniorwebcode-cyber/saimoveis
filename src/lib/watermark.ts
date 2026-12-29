import type { WatermarkPosition, WatermarkSettings } from '../types/domain';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem para aplicar a marca d’água.'));
    img.src = src;
  });
}

export async function inspectLogoTransparency(file: File): Promise<{
  dataUrl: string;
  hasTransparency: boolean;
  width: number;
  height: number;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de logo.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  const maxDim = 200;
  const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl, hasTransparency: false, width: img.width, height: img.height };
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let transparentPixels = 0;
  const totalPixels = data.length / 4;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 245) transparentPixels++;
  }
  const hasTransparency = transparentPixels / totalPixels > 0.03;
  return { dataUrl, hasTransparency, width: img.width, height: img.height };
}

function resolveCoordinates(
  position: WatermarkPosition,
  cw: number,
  ch: number,
  lw: number,
  lh: number,
  marginPx: number
): { x: number; y: number } {
  switch (position) {
    case 'top-left':
      return { x: marginPx, y: marginPx };
    case 'top-right':
      return { x: cw - lw - marginPx, y: marginPx };
    case 'bottom-left':
      return { x: marginPx, y: ch - lh - marginPx };
    case 'center':
      return { x: (cw - lw) / 2, y: (ch - lh) / 2 };
    case 'bottom-right':
    default:
      return { x: cw - lw - marginPx, y: ch - lh - marginPx };
  }
}

export async function applyWatermarkToImage(
  imageSource: File | string,
  settings: WatermarkSettings
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const isFile = typeof imageSource !== 'string';
  const src = isFile ? URL.createObjectURL(imageSource) : imageSource;

  try {
    const baseImg = await loadImage(src);
    const canvas = document.createElement('canvas');
    const maxWidth = 1920;
    const scaleDown = baseImg.width > maxWidth ? maxWidth / baseImg.width : 1;
    canvas.width = Math.round(baseImg.width * scaleDown);
    canvas.height = Math.round(baseImg.height * scaleDown);

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexto Canvas indisponível neste navegador.');

    ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

    if (settings.enabled && settings.logoUrl) {
      const logoImg = await loadImage(settings.logoUrl);
      const targetWidth = Math.max(48, Math.round(canvas.width * (settings.scale / 100)));
      const aspect = logoImg.height / Math.max(1, logoImg.width);
      const targetHeight = Math.round(targetWidth * aspect);
      const marginPx = Math.round(canvas.width * (settings.margin / 100));
      const { x, y } = resolveCoordinates(
        settings.position,
        canvas.width,
        canvas.height,
        targetWidth,
        targetHeight,
        marginPx
      );

      ctx.save();
      ctx.globalAlpha = Math.max(0.08, Math.min(0.85, settings.opacity / 100));
      if (settings.shadow) {
        ctx.shadowColor = 'rgba(11, 58, 110, 0.35)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
      }
      ctx.drawImage(logoImg, x, y, targetWidth, targetHeight);
      ctx.restore();
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar imagem final.'))),
        'image/webp',
        0.9
      );
    });
    const dataUrl = canvas.toDataURL('image/webp', 0.88);
    return { blob, dataUrl, width: canvas.width, height: canvas.height };
  } finally {
    if (isFile) URL.revokeObjectURL(src);
  }
}
