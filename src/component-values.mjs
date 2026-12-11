// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

const scales = {
  'Ω': { M: 1e6, k: 1e3, R: 1 },
  pF: { u: 1e6, n: 1e3, p: 1 },
  'µH': { H: 1e6, m: 1e3, u: 1 },
};

export function formatComponentValue(value, unit) {
  for (const [suffix, scale] of Object.entries(scales[unit])) {
    if (value >= scale) {
      const whole = Math.floor(value / scale);
      const fraction = String(value % scale).padStart(String(scale).length - 1, '0').replace(/0+$/, '');
      return suffix === 'R' ? String(whole) : whole + suffix + fraction;
    }
  }
  return String(value);
}

export function parseComponentValue(text, unit) {
  const input = text.trim().replaceAll('µ', 'u').replaceAll('μ', 'u');
  const [whole, suffix, fraction = ''] = /^(\d+)([A-Za-z])(\d*)$/.exec(input)?.slice(1) ?? [];
  const decimal = /^(\d*\.\d+)([A-Za-z])$/.exec(input);
  const factors = scales[unit];
  const value = whole !== undefined
    ? Number(whole + '.' + fraction) * factors[suffix]
    : decimal
      ? Number(decimal[1]) * factors[decimal[2]]
      : /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input) ? Number(input) : NaN;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) > Number.EPSILON * value * 2 || !(rounded >= 1 && rounded <= 2147483647)) return NaN;
  return rounded;
}
