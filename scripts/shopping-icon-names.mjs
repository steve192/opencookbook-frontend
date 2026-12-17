#!/usr/bin/env node
// Takes the names of the icons the catalogue uses from an apiserver checkout into shoppingIconNames.json, which
// scripts/icons.mjs renders.
//
//   node scripts/shopping-icon-names.mjs <apiserver checkout>
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const apiserver = process.argv[2];
if (!apiserver) {
  console.error('Usage: node scripts/shopping-icon-names.mjs <apiserver checkout>');
  process.exit(1);
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalogue = path.join(path.resolve(apiserver), 'src', 'main', 'resources', 'catalogue');
const names = new Set([
  ...readJson(path.join(catalogue, 'catalogue.json')).foods.map((food) => food.icon),
  ...readJson(path.join(catalogue, 'non-food.json')).items.map((item) => item.icon),
].filter(Boolean));
fs.writeFileSync(path.join(root, 'src', 'helper', 'shopping', 'shoppingIconNames.json'),
    JSON.stringify([...names].sort(), null, 2) + '\n');
