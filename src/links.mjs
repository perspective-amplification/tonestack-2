// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { circuits, createCircuit, tapers } from './circuits.mjs';
import { formatComponentValue, parseComponentValue } from './component-values.mjs';

const factorKeys = ['log', 'logA', 'reverseLog'];
// Parameters that sharing sites and mail tools add to links.
const trackingKeys = new Set(['fbclid', 'gclid', 'dclid', 'msclkid', 'twclid', 'igshid', 'mc_cid', 'mc_eid', '_ga', '_gl', 'ref']);

function tracking(key) {
  const name = key.toLowerCase();
  return name.startsWith('utm_') || trackingKeys.has(name);
}

function factor(text) {
  const value = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
  return value >= 0 && value <= 1 ? value : NaN;
}

function position(text) {
  const value = /^\d{1,2}$/.test(text) ? Number(text) : NaN;
  return value <= 99 ? value : NaN;
}

// Read a query string such as `?circuit=fender&R1=100k&RP3=80&RP1.taper=linear`.
// Returns undefined when the link names no circuit and no settings.
export function readLink(search, fallbackId) {
  const params = new URLSearchParams(search);
  for (const key of [...params.keys()]) if (tracking(key)) params.delete(key);
  if (![...params.keys()].length) return undefined;
  const ignored = [];
  let circuitId = params.get('circuit') ?? fallbackId;
  if (!Object.hasOwn(circuits, circuitId)) {
    ignored.push('circuit=' + circuitId);
    circuitId = fallbackId;
  }
  const circuit = createCircuit(circuitId);
  const pots = new Map(circuit.pots.flatMap(pot => [[pot.id.toLowerCase(), pot], [pot.label.toLowerCase(), pot]]));

  for (const [key, text] of params) {
    if (key === 'circuit') continue;
    let valid = false;
    const component = circuit.components.find(({ id }) => id.toLowerCase() === key.toLowerCase());
    const [potKey, property = 'position'] = key.toLowerCase().split('.');
    const pot = pots.get(potKey);
    if (component) {
      const value = parseComponentValue(text, component.unit);
      if ((valid = Number.isFinite(value))) component.value = value;
    } else if (key === 'algorithm') {
      if ((valid = ['midpoint', 'legacy'].includes(text))) circuit.taperSettings.algorithm = text;
    } else if (factorKeys.includes(key)) {
      const value = factor(text);
      if ((valid = Number.isFinite(value))) circuit.taperSettings[key] = value;
    } else if (pot && property === 'position') {
      const value = position(text);
      if ((valid = Number.isFinite(value))) pot.position = value;
    } else if (pot && property === 'resistance') {
      const value = parseComponentValue(text, 'Ω');
      if ((valid = Number.isFinite(value))) pot.resistance = value;
    } else if (pot && property === 'taper') {
      if ((valid = Object.hasOwn(tapers, text))) pot.taper = text;
    }
    if (!valid) ignored.push(key + '=' + text);
  }
  return { circuitId, circuit, ignored };
}

// Write the circuit and only the settings that differ from its catalogue defaults.
export function writeLink(circuit) {
  const defaults = createCircuit(circuit.catalogueId);
  const params = new URLSearchParams({ circuit: circuit.catalogueId });
  for (const [index, { id, unit, value }] of circuit.components.entries()) {
    if (value !== defaults.components[index].value) params.set(id, formatComponentValue(value, unit));
  }
  for (const [index, { id, position: value, resistance, taper }] of circuit.pots.entries()) {
    const original = defaults.pots[index];
    if (value !== original.position) params.set(id, String(value));
    if (resistance !== original.resistance) params.set(id + '.resistance', formatComponentValue(resistance, 'Ω'));
    if (taper !== original.taper) params.set(id + '.taper', taper);
  }
  if (circuit.pots.length) {
    for (const key of ['algorithm', ...factorKeys]) {
      if (circuit.taperSettings[key] !== defaults.taperSettings[key]) params.set(key, String(circuit.taperSettings[key]));
    }
  }
  return '?' + params;
}
