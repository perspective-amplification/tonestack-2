// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCircuit } from '../src/circuits.mjs';
import { readLink, writeLink } from '../src/links.mjs';

test('An empty query leaves the page at its defaults', () => {
  assert.equal(readLink('', 'fender'), undefined);
  assert.equal(readLink('?utm_source=forum&fbclid=abc', 'fender'), undefined);
});

test('Tracking parameters are dropped without a report', () => {
  const { circuitId, circuit, ignored } = readLink('?circuit=vox&UTM_Medium=social&gclid=1&RP1=10&ref=mail', 'fender');
  assert.equal(circuitId, 'vox');
  assert.deepEqual(ignored, []);
  assert.equal(circuit.pots[0].position, 10);
});

test('A link selects a circuit and applies its settings', () => {
  const { circuitId, circuit, ignored } = readLink(
    '?circuit=marshall&R1=33k&C1=470p&RP1=80&treble=12&RP2.resistance=1M&RP2.taper=log&algorithm=legacy&logA=0.2', 'fender');
  assert.equal(circuitId, 'marshall');
  assert.deepEqual(ignored, []);
  assert.equal(circuit.components.find(({ id }) => id === 'R1').value, 33000);
  assert.equal(circuit.components.find(({ id }) => id === 'C1').value, 470);
  assert.equal(circuit.pots[0].position, 80);
  assert.equal(circuit.pots.find(({ label }) => label === 'Treble').position, 12);
  assert.equal(circuit.pots[1].resistance, 1000000);
  assert.equal(circuit.pots[1].taper, 'log');
  assert.equal(circuit.taperSettings.algorithm, 'legacy');
  assert.equal(circuit.taperSettings.logA, 0.2);
});

test('Invalid link settings are reported and leave defaults in place', () => {
  const { circuitId, circuit, ignored } = readLink('?circuit=nope&R1=lots&RP1=100&RP1.taper=x&log=2&extra=1', 'fender');
  assert.equal(circuitId, 'fender');
  assert.deepEqual(ignored, ['circuit=nope', 'R1=lots', 'RP1=100', 'RP1.taper=x', 'log=2', 'extra=1']);
  assert.deepEqual(circuit, createCircuit('fender'));
});

test('Written links hold only changed settings and read back unchanged', () => {
  assert.equal(writeLink(createCircuit('fender')), '?circuit=fender');
  const circuit = createCircuit('fender');
  circuit.components[1].value = 4700;
  circuit.pots[2].position = 72;
  circuit.pots[0].resistance = 1000000;
  circuit.pots[0].taper = 'linear';
  circuit.taperSettings.algorithm = 'legacy';
  const search = writeLink(circuit);
  assert.equal(search, '?circuit=fender&R1=4k7&RP1.resistance=1M&RP1.taper=linear&RP3=72&algorithm=legacy');
  assert.deepEqual(readLink(search, 'rc').circuit, circuit);
});
