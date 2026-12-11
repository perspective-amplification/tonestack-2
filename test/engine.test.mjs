// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Simulation } from '../build-engine/runtime/eecircuit-engine.mjs';

const runtime = new URL('../build-engine/runtime/', import.meta.url);

test('The release engine registers no bundled model cards and ships source and notices', async () => {
  const simulator = new Simulation();
  await simulator.start();
  const files = simulator.__getSpiceModuleForTests().FS.readdir('/');
  assert.deepEqual(files.filter(name => /^modelcard\.|^sm141064\.ngspice$/i.test(name)), []);
  const wasm = await readFile(new URL('spice.wasm', runtime));
  assert.equal(wasm.subarray(0, 4).toString(), '\0asm');
  for (const marker of ['PTMLP16N', 'modelcard.FreePDK45', 'sky130_fd_pr__nfet_01v8']) {
    assert.equal(wasm.includes(marker), false, marker);
  }
  for (const filename of ['engine-source.tar.gz', 'engine-build.txt', 'eecircuit-engine.LICENSE.txt',
    'ngspice.COPYING.txt', 'emscripten.LICENSE.txt', 'musl.COPYRIGHT.txt', 'compiler-rt.LICENSE.txt']) {
    await access(new URL(filename, runtime));
  }
});
