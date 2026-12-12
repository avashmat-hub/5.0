import test from 'node:test';
import assert from 'node:assert/strict';
import { keyDarkBackgroundToAlpha } from './logoKeyer';

test('keyDarkBackgroundToAlpha zeroes dark pixels, preserves white pixels, and tight-crops', () => {
  // 10x10 image filled with #141414 (20,20,20,255) and a 2x2 white square at (4..5, 4..5)
  const w = 10;
  const h = 10;
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4 + 0] = 20;
    buf[i * 4 + 1] = 20;
    buf[i * 4 + 2] = 20;
    buf[i * 4 + 3] = 255;
  }

  for (let y = 4; y <= 5; y++) {
    for (let x = 4; x <= 5; x++) {
      const idx = (y * w + x) * 4;
      buf[idx + 0] = 255;
      buf[idx + 1] = 255;
      buf[idx + 2] = 255;
    }
  }

  const bounds = keyDarkBackgroundToAlpha(buf, w, h);

  // Corner background pixel must be 100% transparent
  assert.equal(buf[3], 0);
  // White pixel at (4,4) must be 100% opaque
  assert.equal(buf[(4 * w + 4) * 4 + 3], 255);
  // Bounding box includes padding around (4..5, 4..5) clamped to image bounds
  assert.equal(bounds.minX, 0);
  assert.equal(bounds.minY, 0);
  assert.equal(bounds.width, 10);
  assert.equal(bounds.height, 10);
});
