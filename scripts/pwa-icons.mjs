#!/usr/bin/env node
// Renders the icons the web app manifest and iOS ask for from the app icon, the favicon and the Android adaptive icon.
// Runs on every Metro start (see metro.config.js) and renders only when a source changed; the icons are
// generated, never committed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

// The adaptive icon is a 108 unit canvas whose content stays inside its middle 66 units.
const ADAPTIVE_CANVAS = 108;
const ADAPTIVE_SAFE_ZONE = 66;
// A maskable icon may be cropped to a circle; its content has to stay inside the middle 80 %.
const MASKABLE_SAFE_ZONE = 0.8;

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const {expo} = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const icon = path.join(root, expo.icon);
const favicon = path.join(root, expo.web.favicon);
const foreground = path.join(root, expo.android.adaptiveIcon.foregroundImage);
const background = expo.android.adaptiveIcon.backgroundColor;
const outDir = path.join(root, 'public', 'icons');
const stampFile = path.join(outDir, '.stamp');

const stamp = crypto.createHash('sha256')
    .update(fs.readFileSync(icon))
    .update(fs.readFileSync(favicon))
    .update(fs.readFileSync(foreground))
    .update(background)
    .digest('hex');
if (fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8') === stamp) {
  process.exit(0);
}
fs.mkdirSync(outDir, {recursive: true});

const plain = (source, size, file) => sharp(source).resize(size, size).png().toFile(path.join(outDir, file));

// The adaptive foreground on its background, scaled so that its safe zone fills the maskable one.
const maskable = async (size, file) => {
  const scaled = Math.round(size * ADAPTIVE_CANVAS / (ADAPTIVE_SAFE_ZONE / MASKABLE_SAFE_ZONE));
  const inset = Math.round((scaled - size) / 2);
  const content = await sharp(foreground)
      .resize(scaled, scaled)
      .extract({left: inset, top: inset, width: size, height: size})
      .toBuffer();
  await sharp({create: {width: size, height: size, channels: 4, background}})
      .composite([{input: content}])
      .png()
      .toFile(path.join(outDir, file));
};

await Promise.all([
  plain(favicon, 192, 'icon-192.png'),
  plain(favicon, 512, 'icon-512.png'),
  maskable(192, 'maskable-192.png'),
  maskable(512, 'maskable-512.png'),
  // iOS fills transparency with black.
  plain(icon, 180, 'apple-touch-icon.png'),
]);
fs.writeFileSync(stampFile, stamp);
console.log('pwa-icons: rendered the web app icons');
