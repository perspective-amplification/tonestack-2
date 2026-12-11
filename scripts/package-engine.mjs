// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';

const [work, sdk] = process.argv.slice(2);
if (!work || !sdk) throw new Error('Pass the engine work directory and the Emscripten compiler directory.');

const wrapper = join(work, 'eecircuit');
const ngspice = join(work, 'ngspice');
const runtime = join(work, 'runtime');
const source = join(work, 'corresponding-source');
await mkdir(runtime, { recursive: true });
await mkdir(join(source, 'eecircuit'), { recursive: true });
await mkdir(join(source, 'build'), { recursive: true });

const upstreamLink = await readFile(join(wrapper, 'src/simulationLink.ts'), 'utf8');
const modelImports = /^(?:import .* from "\.\/models\/.*";|import \{ strModelCMOS90 \} from "\.\/circuits\.ts";)\r?\n/gm;
const modelBlock = /    module\.FS\?\.writeFile\("\/modelcard\.FreePDK45",[\s\S]*?(?=    \/\/ Set the handler)/;
if ((upstreamLink.match(modelImports)?.length ?? 0) !== 6 || !modelBlock.test(upstreamLink)) {
  throw new Error('Unexpected EEcircuit model initialisation at the pinned revision.');
}
const modelFreeLink = upstreamLink
  .replace(modelImports, '')
  .replace(modelBlock, '')
  .replace('"./spice.js"', '"./spice.mjs"')
  .replace('import { readOutput, ResultType } from "./readOutput.ts";',
    'import { readOutput } from "./readOutput.mjs";\nimport type { ResultType } from "./readOutput.ts";');

const readOutput = await readFile(join(wrapper, 'src/readOutput.ts'), 'utf8');
for (const [filename, content] of [['simulationLink', modelFreeLink], ['readOutput', readOutput]]) {
  await writeFile(join(source, 'eecircuit', filename + '.ts'), content);
  await writeFile(join(runtime, filename === 'simulationLink' ? 'eecircuit-engine.mjs' : 'readOutput.mjs'),
    stripTypeScriptTypes(content, { mode: 'transform' }));
}
for (const filename of ['spice.mjs', 'spice.wasm']) {
  await copyFile(join(ngspice, 'wasm-build/src', filename), join(runtime, filename));
}
await copyFile(join(wrapper, 'LICENSE'), join(runtime, 'eecircuit-engine.LICENSE.txt'));
await copyFile(join(ngspice, 'COPYING'), join(runtime, 'ngspice.COPYING.txt'));
await copyFile(join(sdk, 'LICENSE'), join(runtime, 'emscripten.LICENSE.txt'));
await copyFile(join(sdk, 'system/lib/libc/musl/COPYRIGHT'), join(runtime, 'musl.COPYRIGHT.txt'));
await copyFile(join(sdk, 'system/lib/compiler-rt/LICENSE.TXT'), join(runtime, 'compiler-rt.LICENSE.txt'));
await copyFile(join(wrapper, 'Docker/pre.js'), join(source, 'eecircuit/pre.js'));
await copyFile(join(wrapper, 'Docker/hicum2_patch.sh'), join(source, 'eecircuit/hicum2_patch.sh'));
for (const filename of ['eecircuit-engine.LICENSE.txt', 'ngspice.COPYING.txt',
  'emscripten.LICENSE.txt', 'musl.COPYRIGHT.txt', 'compiler-rt.LICENSE.txt']) {
  await copyFile(join(runtime, filename), join(source, filename));
}
await copyFile(join(work, 'ngspice.tgz'), join(source, 'ngspice.tgz'));
for (const filename of ['build-engine.sh', 'build-engine-msys.sh', 'engine-source.mjs', 'package-engine.mjs']) {
  await copyFile(new URL(filename, import.meta.url), join(source, 'build', filename));
}
