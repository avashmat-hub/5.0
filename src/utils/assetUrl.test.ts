import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssetUrl } from './assetUrl';

test('resolveAssetUrl works cleanly with root, relative, and GitHub Pages subpath bases', () => {
  assert.equal(
    resolveAssetUrl('/assets/aistudio/logo_850b0020.PNG', './'),
    './assets/aistudio/logo_850b0020.PNG'
  );
  assert.equal(
    resolveAssetUrl('assets/aistudio/IMG_9200_afe33a33.JPG', '/sky-rift/'),
    '/sky-rift/assets/aistudio/IMG_9200_afe33a33.JPG'
  );
  assert.equal(
    resolveAssetUrl('/assets/aistudio/IMG_9209_7aaca756.MP4', '/'),
    '/assets/aistudio/IMG_9209_7aaca756.MP4'
  );
});
