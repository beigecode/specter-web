import { copyFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const distDir = join(projectRoot, 'dist');
const publicDir = join(projectRoot, 'public');

// Ensure dist directory exists
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

// Copy manifest.json
copyFileSync(join(publicDir, 'manifest.json'), join(distDir, 'manifest.json'));
console.log('✓ Copied manifest.json');

// Copy icons
const iconsDir = join(publicDir, 'icons');
const distIconsDir = join(distDir, 'icons');

if (!existsSync(distIconsDir)) {
  mkdirSync(distIconsDir, { recursive: true });
}

if (existsSync(iconsDir)) {
  const icons = readdirSync(iconsDir);
  for (const icon of icons) {
    copyFileSync(join(iconsDir, icon), join(distIconsDir, icon));
    console.log(`✓ Copied ${icon}`);
  }
}

console.log('✓ Assets copied successfully!');
