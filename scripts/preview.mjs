// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const files = new Map([
  ['', ['index.html', 'text/html']],
  ['LICENSE.txt', ['LICENSE.txt', 'text/plain']],
  ['THIRD-PARTY.md', ['THIRD-PARTY.md', 'text/plain']],
  ['tonestack-source.tar.gz', ['tonestack-source.tar.gz', 'application/gzip']],
  ['styles.css', ['styles.css', 'text/css']],
  ['pa-tokens.css', ['pa-tokens.css', 'text/css']],
  ['mark-on-dark.svg', ['mark-on-dark.svg', 'image/svg+xml']],
  ['favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['fonts/inter-latin-wght-normal.woff2', ['fonts/inter-latin-wght-normal.woff2', 'font/woff2']],
  ['fonts/jetbrains-mono-latin-wght-normal.woff2', ['fonts/jetbrains-mono-latin-wght-normal.woff2', 'font/woff2']],
  ['fonts/inter-OFL.txt', ['fonts/inter-OFL.txt', 'text/plain']],
  ['fonts/jetbrains-mono-OFL.txt', ['fonts/jetbrains-mono-OFL.txt', 'text/plain']],
  ['component-values.mjs', ['component-values.mjs', 'text/javascript']],
  ['main.mjs', ['main.mjs', 'text/javascript']],
  ['circuits.mjs', ['circuits.mjs', 'text/javascript']],
  ['configuration.mjs', ['configuration.mjs', 'text/javascript']],
  ['links.mjs', ['links.mjs', 'text/javascript']],
  ['plot.mjs', ['plot.mjs', 'text/javascript']],
  ['simulation.mjs', ['simulation.mjs', 'text/javascript']],
  ['vendor/eecircuit-engine.mjs', ['vendor/eecircuit-engine.mjs', 'text/javascript']],
  ['vendor/readOutput.mjs', ['vendor/readOutput.mjs', 'text/javascript']],
  ['vendor/spice.mjs', ['vendor/spice.mjs', 'text/javascript']],
  ['vendor/spice.wasm', ['vendor/spice.wasm', 'application/wasm']],
  ['vendor/engine-source.tar.gz', ['vendor/engine-source.tar.gz', 'application/gzip']],
  ['vendor/engine-build.txt', ['vendor/engine-build.txt', 'text/plain']],
  ['vendor/ngspice.COPYING.txt', ['vendor/ngspice.COPYING.txt', 'text/plain']],
  ['vendor/emscripten.LICENSE.txt', ['vendor/emscripten.LICENSE.txt', 'text/plain']],
  ['vendor/musl.COPYRIGHT.txt', ['vendor/musl.COPYRIGHT.txt', 'text/plain']],
  ['vendor/compiler-rt.LICENSE.txt', ['vendor/compiler-rt.LICENSE.txt', 'text/plain']],
  ['vendor/eecircuit-engine.LICENSE.txt', ['vendor/eecircuit-engine.LICENSE.txt', 'text/plain']],
]);

createServer(async (request, response) => {
  const prefix = '/tonestack-2/';
  const path = request.url.split('?')[0];
  const file = path.startsWith(prefix) && files.get(path.slice(prefix.length));
  if (!file) {
    response.writeHead(404).end();
    return;
  }

  try {
    const [name, type] = file;
    const data = await readFile(new URL('../dist/' + name, import.meta.url));
    response.writeHead(200, { 'Content-Type': type }).end(data);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end('Build the app before starting the preview.');
  }
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
  console.log('http://127.0.0.1:' + this.address().port + '/tonestack-2/');
});
