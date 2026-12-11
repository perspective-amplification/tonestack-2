// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { circuits, createCircuit, makeDeck, splitPot, sweepPositions } from '../src/circuits.mjs';
import { SweepSimulator } from '../src/simulation.mjs';

// Independent nodal analysis of the Qt reference circuits. The two blocks
// represent the real and imaginary parts of the unknown node voltages.
function nodalReference(nodes, build) {
  const size = nodes.length;
  const matrix = Array.from({ length: size * 2 }, () => Array(size * 2 + 1).fill(0));
  function coefficient(rowNode, colNode, real, imaginary) {
    const row = nodes.indexOf(rowNode);
    if (row === -1) return;
    const col = nodes.indexOf(colNode);
    if (col === -1) {
      // VIN fixes node 1 at −1 V and node 0 at 0 V.
      if (colNode === 1) {
        matrix[row][size * 2] += real;
        matrix[row + size][size * 2] += imaginary;
      }
      return;
    }
    matrix[row][col] += real;
    matrix[row][col + size] -= imaginary;
    matrix[row + size][col] += imaginary;
    matrix[row + size][col + size] += real;
  }

  function stamp(from, to, conductance, susceptance) {
    for (const [p, n] of [[from, to], [to, from]]) {
      coefficient(p, p, conductance, susceptance);
      coefficient(p, n, -conductance, -susceptance);
    }
  }
  build(stamp, coefficient);

  for (let i = 0; i < size * 2; i++) {
    let pivot = i;
    for (let row = i + 1; row < size * 2; row++) {
      if (Math.abs(matrix[row][i]) > Math.abs(matrix[pivot][i])) pivot = row;
    }
    [matrix[i], matrix[pivot]] = [matrix[pivot], matrix[i]];
    const divisor = matrix[i][i];
    matrix[i] = matrix[i].map(value => value / divisor);
    for (let row = 0; row < size * 2; row++) {
      if (row === i) continue;
      const scale = matrix[row][i];
      matrix[row] = matrix[row].map((value, col) => value - scale * matrix[i][col]);
    }
  }

  const output = nodes.indexOf(3);
  return [matrix[output][size * 2], matrix[output + size][size * 2]];
}

function fenderReference(hz, position) {
  return nodalReference([2, 3, 10, 11, 12, 13], stamp => {
    const low = total => Math.trunc(total * (position / 99));
    stamp(1, 2, 1 / 38000, 0);
    stamp(3, 0, 1 / 500000, 0);
    stamp(2, 10, 1 / 100000, 0);
    const omega = 2 * Math.PI * hz;
    stamp(2, 11, 0, omega * 270e-12);
    stamp(10, 12, 0, omega * 100e-9);
    stamp(10, 13, 0, omega * 47e-9);
    stamp(12, 13, 1 / low(250000), 0);
    stamp(0, 13, 1 / low(10000), 0);
    stamp(12, 3, 1 / low(250000), 0);
    stamp(3, 11, 1 / (250000 - low(250000)), 0);
  });
}

function pearlReference(hz, position) {
  return nodalReference([2, 3, 10, 12, 13, 15, 17, 18, 20, 21, 22, 30], (stamp, coefficient) => {
    const low = total => Math.trunc(total * (position / 99));
    const resistor = (from, to, ohms) => stamp(from, to, 1 / ohms, 0);
    const omega = 2 * Math.PI * hz;
    const pole = omega * 1000 * 1.5915e-6;
    const gainPerOhm = 10000 / (1 + pole ** 2);
    const opamp = (plus, minus, output) => {
      resistor(plus, minus, 1e7);
      coefficient(output, output, 0.1, 0);
      coefficient(output, plus, -gainPerOhm, gainPerOhm * pole);
      coefficient(output, minus, gainPerOhm, -gainPerOhm * pole);
    };
    resistor(1, 2, 1);
    resistor(3, 0, 10000);
    resistor(12, 13, 2200);
    resistor(17, 18, 2200);
    stamp(12, 18, 0, omega * 4.7e-9);
    stamp(15, 0, 0, omega * 68e-9);
    resistor(3, 10, low(10000));
    resistor(10, 2, 10000 - low(10000));
    resistor(15, 13, 100000 - low(100000));
    resistor(15, 17, 100000 - low(100000));
    opamp(10, 12, 18);
    resistor(18, 21, 22000);
    resistor(10, 20, 22000);
    resistor(21, 0, 22000);
    resistor(20, 22, 22000);
    opamp(21, 20, 22);
    resistor(2, 30, 10000);
    resistor(22, 30, 10000);
    resistor(30, 3, 10000);
    opamp(0, 30, 3);
  });
}

function rcReference(hz, capacitance) {
  const a = 1 + 160001 / 1e7;
  const b = 2 * Math.PI * hz * 160001 * capacitance * 1e-12;
  const denominator = a * a + b * b;
  return [-a / denominator, b / denominator];
}

function compare(samples, reference, report) {
  assert.equal(samples.length, 161);
  let maxError = 0;
  for (const [index, { hz, real, img }] of samples.entries()) {
    assert.ok(Math.abs(hz / (10 * 10 ** (index / 40)) - 1) < 1e-10, 'frequency ' + hz);
    const [expectedReal, expectedImag] = reference(hz);
    const error = Math.hypot(real - expectedReal, img - expectedImag);
    const limit = 1e-8 + 2e-5 * Math.hypot(expectedReal, expectedImag);
    assert.ok(error < limit, 'complex voltage error ' + error + ' V at ' + hz + ' Hz');
    maxError = Math.max(maxError, error);
  }
  report.diagnostic('Max complex voltage error ' + maxError.toExponential(3) + ' V');
}

const simulator = new SweepSimulator(() => import('../build-engine/runtime/eecircuit-engine.mjs'));

for (const capacitance of [1000, 2200]) {
  test('Qt RC baseline at ' + capacitance + ' pF', async report => {
    const circuit = createCircuit('rc');
    circuit.components.find(({ id }) => id === 'C1').value = capacitance;
    compare(await simulator.run(makeDeck(circuit)), hz => rcReference(hz, capacitance), report);
  });
}

for (const position of [10, 49, 90]) {
  test('Qt Fender baseline at linear position ' + position, async report => {
    const circuit = createCircuit('fender');
    for (const pot of circuit.pots) Object.assign(pot, { position, taper: 'linear' });
    compare(await simulator.run(makeDeck(circuit)), hz => fenderReference(hz, position), report);
  });
}

for (const position of [10, 49, 90]) {
  test('Qt Pearl OD5 baseline at linear position ' + position, async report => {
    const circuit = createCircuit('pearlod5');
    for (const pot of circuit.pots) pot.position = position;
    compare(await simulator.run(makeDeck(circuit)), hz => pearlReference(hz, position), report);
  });
}

test('Qt taper algorithms and endpoint splits', () => {
  assert.deepEqual(splitPot(250000, 49, 'linear', 'midpoint'), [123737, 126263]);
  assert.deepEqual(splitPot(250000, 49, 'logA', 'midpoint'), [61465, 188535]);
  assert.deepEqual(splitPot(250000, 49, 'logA', 'legacy'), [64015, 185985]);
  assert.deepEqual(splitPot(250000, 0, 'logA', 'midpoint'), [0, 250000]);
  assert.deepEqual(splitPot(250000, 99, 'logA', 'midpoint'), [250000, 0]);
  assert.deepEqual(splitPot(250000, 0, 'logA', 'legacy'), [2525, 247475]);
  assert.deepEqual(splitPot(250000, 99, 'logA', 'legacy'), [250000, 0]);
});

test('Fender simulates at both control endpoints', async () => {
  const circuit = createCircuit('fender');
  for (const algorithm of ['midpoint', 'legacy']) {
    for (const position of [0, 99]) {
      for (const pot of circuit.pots) pot.position = position;
      assert.equal((await simulator.run(makeDeck(circuit, algorithm))).length, 161);
    }
  }
});

test('LC low-pass preserves the Qt microhenry scale and resonant gain', async report => {
  const samples = await simulator.run(makeDeck(createCircuit('simplelclo')));
  compare(samples, hz => {
    const omega = 2 * Math.PI * hz;
    const real = 1 + 1 / 1e6 - omega ** 2 * 2.5 * 10e-9;
    const imaginary = omega * (10e-9 + 2.5 / 1e6);
    const modulusSquared = real ** 2 + imaginary ** 2;
    return [-real / modulusSquared, imaginary / modulusSquared];
  }, report);
  assert.ok(samples.some(({ real, img }) => Math.hypot(real, img) > 1));
});

for (const [id, circuit] of Object.entries(circuits)) {
  test(circuit.name + ' simulates with catalogue defaults', async () => {
    const samples = await simulator.run(makeDeck(createCircuit(id)));
    assert.equal(samples.length, 161);
  });
}

test('Fixed plot ranges contain catalogue defaults and LC and Pearl peaks', async () => {
  for (const [id, { plotRange: { min, max, step } }] of Object.entries(circuits)) {
    assert.ok(min < 0 && max >= 0 && step > 0 && (max - min) % step === 0, id);
    const circuit = createCircuit(id);
    const positions = id === 'pearlod5' ? [0, 49, 99] : [49];
    for (const boost of positions) {
      if (id === 'pearlod5') circuit.pots[0].position = boost;
      const samples = await simulator.run(makeDeck(circuit));
      for (const { real, img } of samples) {
        const db = 20 * Math.log10(Math.hypot(real, img));
        assert.ok(db >= min && db <= max, id + ' @ ' + boost + ': ' + db + ' dB');
      }
    }
  }
});

test('Potentiometer sweeps produce distinct integer positions within the requested bounds', () => {
  assert.deepEqual(sweepPositions(0, 99, 5), [0, 25, 50, 74, 99]);
  assert.deepEqual(sweepPositions(10, 90, 3), [10, 50, 90]);
  for (const args of [[99, 0, 5], [1, 3, 4], [0, 99, 13], [0.5, 99, 2], [1, 100, 2]]) {
    assert.throws(() => sweepPositions(...args), /distinct positions/);
  }
});
