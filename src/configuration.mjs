// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { circuits, createCircuit, defaultTaperSettings, tapers } from './circuits.mjs';

const format = 'tonestack-2';
const qtTapers = Object.keys(tapers);
const qtDecks = new Map(Object.keys(circuits).map(id => [id + '.cir', id]));
qtDecks.delete('rc.cir');
qtDecks.set('simplerclo.cir', 'rc');

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function integer(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(label + ' must be a whole number from ' + min + ' to ' + max + '.');
  }
  return value;
}

function text(value, fallback) {
  return typeof value === 'string' ? value.trim().slice(0, 120) || fallback : fallback;
}

function readTaperSettings(input) {
  if (!object(input) || !['midpoint', 'legacy'].includes(input.algorithm)) {
    throw new Error('Unknown taper algorithm.');
  }
  const settings = { algorithm: input.algorithm };
  for (const key of ['log', 'logA', 'reverseLog']) {
    const value = input[key];
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('The ' + key + ' taper factor must be between 0 and 1.');
    }
    settings[key] = value;
  }
  return settings;
}

function catalogueCircuit(id) {
  if (typeof id !== 'string' || !Object.hasOwn(circuits, id)) throw new Error('The circuit is outside the browser catalogue.');
  return createCircuit(id);
}

function nativeCircuit(data) {
  if (!object(data)) throw new Error('Missing circuit configuration.');
  const circuit = catalogueCircuit(data.catalogueId);
  circuit.name = text(data.name, circuit.name);
  circuit.taperSettings = readTaperSettings(data.taperSettings);

  for (const [field, targets] of [['components', circuit.components], ['pots', circuit.pots]]) {
    const input = data[field];
    if (!Array.isArray(input) || input.length !== targets.length) {
      throw new Error('The ' + field + ' do not match the catalogue circuit.');
    }
    const items = new Map(input.map(item => [item?.id, item]));
    for (const target of targets) {
      const value = items.get(target.id);
      if (!object(value)) throw new Error('Missing ' + target.id + '.');
      if (field === 'components') {
        target.value = integer(value.value, 1, 2147483647, target.id);
      } else {
        target.resistance = integer(value.resistance, 1, 2147483647, target.id);
        target.position = integer(value.position, 0, 99, target.id + ' position');
        if (!Object.hasOwn(tapers, value.taper)) throw new Error('Unknown taper for ' + target.id + '.');
        target.taper = value.taper;
        target.label = text(value.label, target.label);
      }
    }
  }
  return circuit;
}

function qtCircuit(entry, inheritedTapers) {
  if (!object(entry)) throw new Error('Expected a circuit object.');
  const source = typeof entry.command === 'string'
    ? /^source\s+(?:"([^"\r\n]+)"|([^"\r\n]+))$/i.exec(entry.command.trim())
    : null;
  const filename = (source?.[1] ?? source?.[2] ?? '').replaceAll('\\', '/').split('/').pop().toLowerCase();
  const circuit = catalogueCircuit(qtDecks.get(filename));
  circuit.name = text(entry.circuitname, circuit.name);

  const qtTaper = entry.taperSettings;
  if (qtTaper !== undefined && !object(qtTaper)) throw new Error('Invalid Qt taper settings.');
  if (qtTaper && Object.keys(qtTaper).length) {
    circuit.taperSettings = readTaperSettings({
      ...defaultTaperSettings,
      ...qtTaper,
      algorithm: qtTaper.algorithm === 1 ? 'legacy' : 'midpoint',
    });
  } else {
    circuit.taperSettings = { ...inheritedTapers };
    for (const key of ['log', 'logA', 'reverseLog']) {
      if (!Number.isFinite(inheritedTapers[key])) circuit.taperSettings[key] = defaultTaperSettings[key];
    }
  }

  const indexed = { R: 'resistors', C: 'capacitors', L: 'inductors' };
  for (const component of circuit.components) {
    const key = component.id;
    const sourceLoad = { R98: 'rS', R99: 'rL' }[key];
    const kind = indexed[key[0]];
    if (!sourceLoad && entry[kind] !== undefined && !Array.isArray(entry[kind])) {
      throw new Error('Invalid Qt ' + kind + ' array.');
    }
    // Qt binds component arrays by position, irrespective of the stored ID.
    const value = sourceLoad ? entry[sourceLoad] : entry[kind]?.[Number(key.slice(1)) - 1];
    if (value !== undefined) {
      component.value = integer(value?.value, 1, 2147483647, key);
    }
  }
  for (const pot of circuit.pots) {
    const input = entry['pot' + pot.id.slice(2)];
    if (input === undefined) continue;
    if (!object(input)) throw new Error('Invalid Qt ' + pot.id + '.');
    if (input.ganged !== undefined && input.ganged !== Boolean(pot.gang)) {
      throw new Error(pot.id + ' ganging does not match the built-in circuit.');
    }
    pot.resistance = integer(input.value ?? pot.resistance, 1, 2147483647, pot.id);
    pot.position = Math.max(0, Math.min(99, integer(input.position ?? 49, -2147483648, 2147483647, pot.id + ' position')));
    pot.taper = qtTapers[integer(input.type ?? qtTapers.indexOf(pot.taper), 0, 4, pot.id + ' taper')];
    pot.label = text(input.function, pot.label);
  }
  return circuit;
}

export function readConfiguration(contents, inheritedTapers = defaultTaperSettings) {
  let document;
  try {
    document = JSON.parse(contents.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('The file does not contain valid JSON.');
  }

  if (document?.format === format) {
    if (document.version !== 1) throw new Error('Unsupported ToneStack 2 file version.');
    return { entries: [nativeCircuit(document.circuit)], skipped: [] };
  }
  if (!Array.isArray(document?.circuits) || !document.circuits.length) {
    throw new Error('Choose a ToneStack 2 configuration or a Qt .tsc file with circuits.');
  }

  if (document.formatVersion !== undefined && ![1, 2].includes(document.formatVersion)) {
    throw new Error('Unsupported Qt configuration version.');
  }

  const entries = [];
  const skipped = [];
  for (const [index, entry] of document.circuits.entries()) {
    try {
      entries.push(qtCircuit(entry, inheritedTapers));
    } catch (error) {
      skipped.push(text(entry?.circuitname, 'Circuit ' + (index + 1)) + ' (' + error.message + ')');
    }
  }
  if (!entries.length) throw new Error('No circuits imported. ' + skipped.slice(0, 3).join(' '));
  return { entries, skipped };
}

export function writeConfiguration(circuit) {
  const { catalogueId, name, components, pots, taperSettings } = circuit;
  return JSON.stringify({
    format,
    version: 1,
    circuit: {
      catalogueId, name, taperSettings,
      components: components.map(({ id, value }) => ({ id, value })),
      pots: pots.map(({ id, resistance, position, taper, label }) => ({ id, resistance, position, taper, label })),
    },
  }, null, 2) + '\n';
}
