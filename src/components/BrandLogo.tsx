import { useEffect, useState } from 'react';
import { keyDarkBackgroundToAlpha } from '../utils/logoKeyer';
import { assetUrl } from '../utils/assetUrl';

const LOGO_SRC = assetUrl('/assets/aistudio/logo_850b0020.PNG');

let cachedTransparentUrl: string | null = null;
let pendingPromise: Promise<string> | null = null;

function buildTransparentLogoUrl(): Promise<string> {
  if (cachedTransparentUrl) return Promise.resolve(cachedTransparentUrl);
  if (pendingPromise) return pendingPromise;

  pendingPromise = new Promise<string>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(LOGO_SRC)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(LOGO_SRC);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const bounds = keyDarkBackgroundToAlpha(imageData.data, w, h);
        ctx.putImageData(imageData, 0, 0);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = bounds.width;
        outCanvas.height = bounds.height;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(LOGO_SRC);
          return;
        }
        outCtx.drawImage(
          srcCanvas,
          bounds.minX,
          bounds.minY,
          bounds.width,
          bounds.height,
          0,
          0,
          bounds.width,
          bounds.height
        );

        const dataUrl = outCanvas.toDataURL('image/png');
        cachedTransparentUrl = dataUrl;
        resolve(dataUrl);
      } catch {
        resolve(LOGO_SRC);
      }
    };
    img.onerror = () => resolve(LOGO_SRC);
    img.src = LOGO_SRC;
  });

  return pendingPromise;
}

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({ className = 'h-10 w-auto', alt = 'SKY RIFT' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(() => cachedTransparentUrl || LOGO_SRC);
  const isKeyed = src.startsWith('data:image/png');

  useEffect(() => {
    let active = true;
    void buildTransparentLogoUrl().then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`${className} object-contain select-none`}
      style={
        isKeyed
          ? { filter: 'drop-shadow(0 2px 12px rgba(231, 189, 100, 0.22))' }
          : { mixBlendMode: 'lighten', filter: 'contrast(1.45) brightness(1.06)' }
      }
    />
  );
}
