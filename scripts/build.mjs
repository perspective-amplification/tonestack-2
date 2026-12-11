// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { spawnSync } from 'node:child_process';
import { access, copyFile, cp } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const vendor = new URL('dist/vendor/', root);
const runtime = new URL('build-engine/runtime/', root);

try {
  await Promise.all(['eecircuit-engine.mjs', 'spice.mjs', 'spice.wasm', 'engine-source.tar.gz']
    .map(name => access(new URL(name, runtime))));
  await cp(runtime, vendor, { recursive: true });
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  throw new Error('Build the model-free simulator first. See docs/design/build-and-validation.md.');
}
await cp(new URL('src/', root), new URL('dist/', root), { recursive: true });
await copyFile(new URL('LICENSE', root), new URL('dist/LICENSE.txt', root));
await copyFile(new URL('docs/third-party.md', root), new URL('dist/THIRD-PARTY.md', root));

const source = spawnSync('tar', ['-czf', 'dist/tonestack-source.tar.gz',
  'src', 'scripts', 'test', 'docs', 'package.json', 'package-lock.json', 'LICENSE', 'README.md'],
{ cwd: root, stdio: 'inherit' });
if (source.error) throw source.error;
if (source.status !== 0) throw new Error('Could not archive the application source.');
