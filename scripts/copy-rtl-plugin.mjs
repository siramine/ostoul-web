import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(
  root,
  'node_modules',
  '@mapbox',
  'mapbox-gl-rtl-text',
  'dist',
  'mapbox-gl-rtl-text.js',
);
const dest = join(root, 'public', 'mapbox-gl-rtl-text.js');

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log('Copied mapbox-gl-rtl-text.js → public/');
