import React, { useEffect, useState } from 'react';

interface NormalizedResult {
  src: string;
  isNormalizedCanvas: boolean;
  aspectRatio: number;
}

const normalizationCache = new Map<string, NormalizedResult>();
const pendingNormalizations = new Map<string, Promise<NormalizedResult>>();

const TARGET_WIDTH = 720;
const TARGET_HEIGHT = 540; // 4:3 uniform studio aspect
const SAFE_WIDTH_RATIO = 0.96;
const SAFE_HEIGHT_RATIO = 0.88;

function canPixelRead(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) {
    return true;
  }
  if (typeof window !== 'undefined') {
    try {
      const url = new URL(src, window.location.origin);
      return url.origin === window.location.origin;
    } catch {
      return false;
    }
  }
  return false;
}

function normalizeImageUrl(src: string): Promise<NormalizedResult> {
  const cached = normalizationCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = pendingNormalizations.get(src);
  if (existing) return existing;

  const promise = new Promise<NormalizedResult>((resolve) => {
    if (typeof window === 'undefined' || !src) {
      resolve({ src, isNormalizedCanvas: false, aspectRatio: 4 / 3 });
      return;
    }

    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      const nw = img.naturalWidth || TARGET_WIDTH;
      const nh = img.naturalHeight || TARGET_HEIGHT;
      const naturalRatio = nw / nh;

      if (!canPixelRead(src)) {
        const res: NormalizedResult = {
          src,
          isNormalizedCanvas: false,
          aspectRatio: naturalRatio
        };
        normalizationCache.set(src, res);
        resolve(res);
        return;
      }

      try {
        // Sample onto a bounded analysis canvas for fast bounding-box detection
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(nw, nh));
        const sw = Math.max(1, Math.round(nw * scale));
        const sh = Math.max(1, Math.round(nh * scale));

        const probeCanvas = document.createElement('canvas');
        probeCanvas.width = sw;
        probeCanvas.height = sh;
        const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
        if (!probeCtx) {
          const res: NormalizedResult = { src, isNormalizedCanvas: false, aspectRatio: naturalRatio };
          normalizationCache.set(src, res);
          resolve(res);
          return;
        }

        probeCtx.drawImage(img, 0, 0, sw, sh);
        const { data } = probeCtx.getImageData(0, 0, sw, sh);

        // Verify corners are light/transparent before trimming (avoid trimming full-bleed photos)
        const isLightOrTransparent = (px: number, py: number) => {
          const idx = (py * sw + px) * 4;
          const a = data[idx + 3];
          if (a < 25) return true;
          return data[idx] > 234 && data[idx + 1] > 234 && data[idx + 2] > 234;
        };

        const cornersLight =
          isLightOrTransparent(1, 1) &&
          isLightOrTransparent(sw - 2, 1) &&
          isLightOrTransparent(1, sh - 2) &&
          isLightOrTransparent(sw - 2, sh - 2);

        if (!cornersLight) {
          const res: NormalizedResult = { src, isNormalizedCanvas: false, aspectRatio: naturalRatio };
          normalizationCache.set(src, res);
          resolve(res);
          return;
        }

        let minX = sw;
        let minY = sh;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const idx = (y * sw + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            const isBg = a < 18 || (r > 243 && g > 243 && b > 243);
            if (!isBg) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          const res: NormalizedResult = { src, isNormalizedCanvas: false, aspectRatio: naturalRatio };
          normalizationCache.set(src, res);
          resolve(res);
          return;
        }

        // Map detected bounding box back to full-resolution coordinates with a small safety pad
        const pad = 4;
        const srcX = Math.max(0, Math.floor((minX - pad) / scale));
        const srcY = Math.max(0, Math.floor((minY - pad) / scale));
        const srcRight = Math.min(nw, Math.ceil((maxX + pad + 1) / scale));
        const srcBottom = Math.min(nh, Math.ceil((maxY + pad + 1) / scale));
        const cropW = Math.max(1, srcRight - srcX);
        const cropH = Math.max(1, srcBottom - srcY);

        // Draw onto standardized 720x540 pure white studio canvas
        const outCanvas = document.createElement('canvas');
        outCanvas.width = TARGET_WIDTH;
        outCanvas.height = TARGET_HEIGHT;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          const res: NormalizedResult = { src, isNormalizedCanvas: false, aspectRatio: naturalRatio };
          normalizationCache.set(src, res);
          resolve(res);
          return;
        }

        outCtx.fillStyle = '#FFFFFF';
        outCtx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = 'high';

        const maxDrawW = TARGET_WIDTH * SAFE_WIDTH_RATIO;
        const maxDrawH = TARGET_HEIGHT * SAFE_HEIGHT_RATIO;
        const fitScale = Math.min(maxDrawW / cropW, maxDrawH / cropH);
        const drawW = cropW * fitScale;
        const drawH = cropH * fitScale;
        const drawX = (TARGET_WIDTH - drawW) / 2;
        const drawY = (TARGET_HEIGHT - drawH) / 2;

        outCtx.drawImage(img, srcX, srcY, cropW, cropH, drawX, drawY, drawW, drawH);

        const dataUrl = outCanvas.toDataURL('image/webp', 0.92);
        const res: NormalizedResult = {
          src: dataUrl,
          isNormalizedCanvas: true,
          aspectRatio: TARGET_WIDTH / TARGET_HEIGHT
        };
        normalizationCache.set(src, res);
        resolve(res);
      } catch {
        const res: NormalizedResult = { src, isNormalizedCanvas: false, aspectRatio: naturalRatio };
        normalizationCache.set(src, res);
        resolve(res);
      }
    };

    img.onerror = () => {
      resolve({ src, isNormalizedCanvas: false, aspectRatio: 4 / 3 });
    };

    img.src = src;
  }).finally(() => {
    pendingNormalizations.delete(src);
  });

  pendingNormalizations.set(src, promise);
  return promise;
}

interface NormalizedProductImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  width?: number;
  height?: number;
  sizes?: string;
  draggable?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  blendMultiply?: boolean;
}

export const NormalizedProductImage: React.FC<NormalizedProductImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  loading = 'lazy',
  width,
  height,
  sizes,
  draggable,
  fetchPriority,
  blendMultiply = true
}) => {
  const [activeSrc, setActiveSrc] = useState(src || fallbackSrc);
  const [didFallback, setDidFallback] = useState(false);
  const [normalized, setNormalized] = useState<NormalizedResult | null>(() => {
    const target = src || fallbackSrc;
    return normalizationCache.get(target) || null;
  });

  useEffect(() => {
    const target = src || fallbackSrc;
    setActiveSrc(target);
    setDidFallback(false);
    const cached = normalizationCache.get(target);
    if (cached) {
      setNormalized(cached);
      return;
    }

    let cancelled = false;
    setNormalized(null);

    normalizeImageUrl(target).then((res) => {
      if (!cancelled) {
        setNormalized(res);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src, fallbackSrc]);

  const resolvedSrc = normalized?.src || activeSrc;

  // For non-canvas external images, compensate internal studio margins so all frames fill the display
  const getStudioStyle = (): React.CSSProperties | undefined => {
    if (normalized?.isNormalizedCanvas) {
      return undefined;
    }
    const ratio = normalized?.aspectRatio;
    if (!ratio) return { transform: 'scale(1.06)' };
    if (ratio >= 1.85) {
      // Wide tight-cropped frame -> full width without clipping
      return { transform: 'scale(1)' };
    }
    if (ratio <= 1.05) {
      // Square / tall image with built-in studio padding -> zoom to fill card width cleanly
      return { transform: 'scale(1.18)' };
    }
    return { transform: 'scale(1.08)' };
  };

  return (
    <span className="w-full h-full flex items-center justify-center" style={getStudioStyle()}>
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        width={width}
        height={height}
        sizes={sizes}
        draggable={draggable}
        {...(fetchPriority ? ({ fetchPriority } as Record<string, string>) : {})}
        onError={(e) => {
          if (!didFallback && fallbackSrc && activeSrc !== fallbackSrc) {
            setDidFallback(true);
            setActiveSrc(fallbackSrc);
            setNormalized(null);
          } else {
            // Stop retry loop if even fallback fails
            (e.currentTarget as HTMLImageElement).onerror = null;
          }
        }}
        className={`${blendMultiply ? 'mix-blend-multiply' : ''} ${className}`}
      />
    </span>
  );
};
