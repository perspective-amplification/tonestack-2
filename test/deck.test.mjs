// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import test from 'node:test';
import assert from 'node:assert/strict';
import { circuits, createCircuit, makeDeck } from '../src/circuits.mjs';

test('pots at either end stop never produce a zero-ohm resistor', () => {
  for (const id of Object.keys(circuits)) {
    for (const position of [0, 99]) {
      const circuit = createCircuit(id);
      for (const pot of circuit.pots) pot.position = position;
      for (const line of makeDeck(circuit).split('\n')) {
        const [name, , , value] = line.split(' ');
        if (/^R[PL]/.test(name) || /^RP\d(LO|HI)2?$/.test(name)) assert.ok(Number(value) >= 1, `${id} at ${position}: ${line}`);
      }
    }
  }
});
