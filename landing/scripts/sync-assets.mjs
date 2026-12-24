// Copies the app icons to public/ (gitignored) before dev and build.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const assets = new URL('../../assets/', import.meta.url);
const target = new URL('../public/', import.meta.url);
// iOS fills transparency with black, so its icon keeps the background.
const icons = { 'icon-transparent.png': 'favicon.png', 'icon.png': 'apple-touch-icon.png' };

mkdirSync(target, { recursive: true });
for (const [source, copy] of Object.entries(icons)) {
  const icon = fileURLToPath(new URL(source, assets));
  if (!existsSync(icon)) {
    console.error(`sync-assets: app icon not found at ${icon}`);
    process.exit(1);
  }
  copyFileSync(icon, new URL(copy, target));
}
