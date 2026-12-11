// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatComponentValue, parseComponentValue } from '../src/component-values.mjs';

test('Schematic notation preserves whole base-unit values', () => {
  for (const [value, unit, notation] of [
    [4700, 'Ω', '4k7'], [160001, 'Ω', '160k001'], [1000000, 'Ω', '1M'],
    [2200, 'pF', '2n2'], [270, 'pF', '270p'], [4700000, 'pF', '4u7'],
    [2500000, 'µH', '2H5'], [22, 'µH', '22u'], [2147483647, 'Ω', '2147M483647'],
  ]) {
    assert.equal(formatComponentValue(value, unit), notation);
    assert.equal(parseComponentValue(notation, unit), value);
    assert.equal(parseComponentValue(String(value), unit), value);
  }
  assert.equal(parseComponentValue('2.2n', 'pF'), 2200);
  assert.equal(parseComponentValue('2.2e3', 'pF'), 2200);
  assert.equal(parseComponentValue('22µ', 'µH'), 22);
  for (const invalid of ['', '-12', '0', '2k7', '1p5', '2147483648']) {
    assert.ok(Number.isNaN(parseComponentValue(invalid, 'pF')), invalid);
  }
});
