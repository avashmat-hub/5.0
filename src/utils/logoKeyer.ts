export interface KeyedCropBounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

/**
 * Converts a dark-background monochrome logo (RGBA Uint8ClampedArray)
 * into a truly transparent RGBA buffer with clean anti-aliased edges
 * and returns the tight bounding box of the visible artwork.
 */
export function keyDarkBackgroundToAlpha(
  data: Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  tintRgb: readonly [number, number, number] = [245, 242, 236],
  lowThreshold = 42,
  highThreshold = 180
): KeyedCropBounds {
  let minX = imgWidth;
  let minY = imgHeight;
  let maxX = -1;
  let maxY = -1;
  const span = Math.max(1, highThreshold - lowThreshold);

  for (let y = 0; y < imgHeight; y++) {
    for (let x = 0; x < imgWidth; x++) {
      const idx = (y * imgWidth + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      let alpha = 0;
      if (lum >= highThreshold) {
        alpha = 255;
      } else if (lum > lowThreshold) {
        alpha = Math.round(((lum - lowThreshold) / span) * 255);
      }

      data[idx] = tintRgb[0];
      data[idx + 1] = tintRgb[1];
      data[idx + 2] = tintRgb[2];
      data[idx + 3] = alpha;

      if (alpha > 16) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { minX: 0, minY: 0, width: imgWidth, height: imgHeight };
  }

  const pad = 4;
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(imgWidth - 1, maxX + pad);
  const y1 = Math.min(imgHeight - 1, maxY + pad);

  return {
    minX: x0,
    minY: y0,
    width: x1 - x0 + 1,
    height: y1 - y0 + 1,
  };
}
