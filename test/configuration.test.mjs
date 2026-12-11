// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readConfiguration, writeConfiguration } from '../src/configuration.mjs';
import { createCircuit, makeDeck } from '../src/circuits.mjs';
import { SweepSimulator } from '../src/simulation.mjs';

const pearl = {
  circuitname: 'Pearl test',
  command: 'source "D:\\ToneStack Qt\\circuits\\active\\pearlod5.cir"',
  image: 'ignored.png',
  rS: { id: 98, value: 20 },
  rL: { id: 99, value: 12000 },
  resistors: [{ id: 5, value: 2500 }, { id: 2, value: 2300 }],
  capacitors: [{ id: 1, value: 5000 }, { id: 2, value: 69000 }],
  inductors: [],
  pot1: { id: 1, value: 10500, function: 'Gain', type: 0, position: 81 },
  pot3: { id: 3, value: 110000, function: 'Band', type: 2, position: 32, ganged: true },
  taperSettings: { algorithm: 0, log: 0.17, logA: 0.32, reverseLog: 0.89 },
};

test('Qt v2 values, pot ganging and taper factors survive native round trip', async () => {
  const { entries: [legacy] } = readConfiguration(JSON.stringify({ formatVersion: 2, circuits: [pearl] }));
  const { entries: [restored] } = readConfiguration(writeConfiguration(legacy));
  assert.deepEqual(restored, legacy);
  assert.equal(legacy.components.find(({ id }) => id === 'R1').value, 2500);
  assert.deepEqual(legacy.taperSettings, { algorithm: 'midpoint', log: 0.17, logA: 0.32, reverseLog: 0.89 });
  assert.equal(legacy.pots[1].position, 32);
  assert.equal(legacy.pots[1].label, 'Band');
  const deck = makeDeck(legacy);
  assert.match(deck, /RP3HI 15 13 (\d+)\nRP3HI2 15 17 \1/);
  const defaultFactors = createCircuit('pearlod5').taperSettings;
  assert.notEqual(makeDeck({ ...legacy, taperSettings: defaultFactors }), deck);

  const simulator = new SweepSimulator(() => import('../build-engine/runtime/eecircuit-engine.mjs'));
  const before = await simulator.run(deck);
  const after = await simulator.run(makeDeck(restored));
  assert.equal(before.length, 161);
  assert.deepEqual(after, before);
});

test('Legacy catalogues use midpoint pot position and preserve circuit units', () => {
  const { entries, skipped } = readConfiguration('\uFEFF' + JSON.stringify({ circuits: [
    { command: 'source ../circuits/marshall.cir', pot1: { value: 900000, type: 1 } },
    { command: 'source ../circuits/basic/simplelclo.cir', inductors: [{ value: 3500000 }] },
    { circuitname: 'Unknown external deck', command: 'source ../circuits/active/vortex.cir' },
  ] }));
  assert.equal(skipped.length, 1);
  assert.equal(entries[0].pots[0].position, 49);
  assert.match(makeDeck(entries[1]), /L1 2 3 3500000u/);
});

test('Invalid values, unsupported versions and external simulator commands are rejected', () => {
  for (const raw of [
    '{',
    '{"format":"tonestack-2","version":99}',
    JSON.stringify({ circuits: [{ command: 'source remote.cir' }] }),
    JSON.stringify({ circuits: [{ command: 'source fender.cir\nrun' }] }),
    JSON.stringify({ circuits: [{ ...pearl, rS: { value: 'not numeric' } }] }),
    JSON.stringify({ circuits: [{ ...pearl, pot3: { ...pearl.pot3, ganged: false } }] }),
  ]) assert.throws(() => readConfiguration(raw));
});
