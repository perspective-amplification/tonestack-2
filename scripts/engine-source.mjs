// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { readFile, writeFile } from 'node:fs/promises';

const [action, file] = process.argv.slice(2);
if (action !== 'patch' || !file) throw new Error('Expected patch and the ngspice control.c path.');
let source = await readFile(file, 'utf8');
const header = '#include "ngspice/ngspice.h"';
const command = 'freewl = wlist = getcommand(string);';
if (!source.includes(header) || !source.includes(command)) throw new Error('ngspice source does not match the pinned revision.');

source = source.replace(header, `#include <emscripten.h>

// Yield to the EEcircuit run loop before reading the next frontend command.
EM_ASYNC_JS(void, tonestack_wait_for_command, (), {
    if (Module["handleThings"]) {
        await new Promise((resolve) => { Module["handleThings"](); });
    }
});

${header}`);
source = source.replace(command, 'tonestack_wait_for_command();\n        ' + command);
await writeFile(file, source);
