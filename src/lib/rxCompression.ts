/**
 * Ultra-Compact Prescription Photo Compression (Firestore Safe-Mode)
 * Resizes max width to 800px, converts pixels to grayscale, and encodes as JPEG
 * starting at 0.55 quality, guaranteeing output strictly under 60 KB.
 */

const MAX_BYTES = 60 * 1024; // 60 KB ceiling

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.ceil((base64.length * 3) / 4);
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode prescription image file.'));
    };
    img.src = objectUrl;
  });
}

function renderGrayscaleJpeg(img: HTMLImageElement, maxWidth: number, quality: number): string {
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for prescription compression.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Explicit pixel-level grayscale luminance conversion (cross-browser guaranteed)
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
  ctx.putImageData(imageData, 0, 0);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressPrescriptionPhoto(file: File): Promise<{
  dataUrl: string;
  byteSize: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG, PNG, WEBP, HEIC) for automatic compression.');
  }

  const img = await loadImageFromFile(file);

  // Primary target: maxWidth 800px, grayscale JPEG at 0.55 quality
  let dataUrl = renderGrayscaleJpeg(img, 800, 0.55);
  let byteSize = estimateBase64Bytes(dataUrl);

  // Progressive fallback passes if image still exceeds 60 KB
  const fallbacks: Array<{ w: number; q: number }> = [
    { w: 800, q: 0.45 },
    { w: 720, q: 0.4 },
    { w: 640, q: 0.35 },
    { w: 540, q: 0.3 },
  ];

  for (const step of fallbacks) {
    if (byteSize <= MAX_BYTES) break;
    dataUrl = renderGrayscaleJpeg(img, step.w, step.q);
    byteSize = estimateBase64Bytes(dataUrl);
  }

  if (byteSize > MAX_BYTES) {
    throw new Error('Prescription photo remains larger than 60 KB after compression. Please crop closer to the prescription text.');
  }

  return { dataUrl, byteSize };
}
