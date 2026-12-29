#!/usr/bin/env node
// Notes when the app is built, shown next to the version to tell two builds of one version apart. Releases have
// none. A file rather than the app config, because Metro would keep serving the config of an earlier web build.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const outputPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'helper', 'buildTime.generated.json');
const isRelease = process.env.RELEASE_BUILD === 'true' || process.env.EAS_BUILD_PROFILE?.startsWith('production');

fs.writeFileSync(outputPath, JSON.stringify({builtAt: isRelease ? null : new Date().toISOString()}) + '\n');
