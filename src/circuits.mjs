// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

const resistor = (id, label, from, to, value) => ({ id, label, from, to, value, unit: 'Ω' });
const capacitor = (id, from, to, value) => ({ id, label: id, from, to, value, unit: 'pF' });
const inductor = (id, from, to, value) => ({ id, label: id, from, to, value, unit: 'µH' });
const pot = (id, label, lowNodes, highNodes, resistance, taper, gang) => ({
  id, label, lowNodes, highNodes, resistance, taper, position: 49, gang,
});

// Re-express the Qt OPAMP1 equivalent circuit using named local nodes.
const singlePoleOpAmp = [
  '.subckt OPAMP1 plus minus output',
  'Rinput plus minus 10MEG',
  'Egain gain 0 plus minus 100K',
  'Rpole gain pole 1K',
  'Cpole pole 0 1.5915U',
  'Ebuffer buffer 0 pole 0 1',
  'Routput buffer output 10',
  '.ends OPAMP1',
];

export const circuits = {
  rc: {
    plotRange: { min: -60, max: 0, step: 10 },
    name: 'RC low-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      resistor('R1', 'Series resistance (R1)', 2, 3, 160000),
      capacitor('C1', 3, 0, 1000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000000),
    ],
    pots: [],
  },
  fender: {
    plotRange: { min: -60, max: 20, step: 10 },
    name: 'Fender tone stack',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'Slope resistance (R1)', 2, 10, 100000),
      capacitor('C1', 2, 11, 270),
      capacitor('C2', 10, 12, 100000),
      capacitor('C3', 10, 13, 47000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 500000),
    ],
    pots: [
      pot('RP1', 'Bass', [12, 13], [12, 12], 250000, 'logA'),
      pot('RP2', 'Mid', [0, 13], [13, 13], 10000, 'linear'),
      pot('RP3', 'Treble', [12, 3], [3, 11], 250000, 'logA'),
    ],
  },
  simplerchi: {
    plotRange: { min: -60, max: 0, step: 10 },
    name: 'RC high-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      resistor('R1', 'R1', 0, 3, 160000),
      capacitor('C1', 2, 3, 1000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000000),
    ],
    pots: [],
  },
  rchivar: {
    plotRange: { min: -120, max: 0, step: 20 },
    name: 'Variable RC high-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      capacitor('C1', 2, 3, 100000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000000),
    ],
    pots: [
      pot('RP2', 'Load', [10, 3], [3, 3], 160000, 'linear'),
    ],
    fixed: ['RLIMIT 0 10 1'],
  },
  simplerlhi: {
    plotRange: { min: -60, max: 0, step: 10 },
    name: 'RL high-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      resistor('R1', 'R1', 2, 3, 63000),
      inductor('L1', 0, 3, 10000000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000000),
    ],
    pots: [],
  },
  simplerllo: {
    plotRange: { min: -60, max: 0, step: 10 },
    name: 'RL low-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      resistor('R1', 'R1', 0, 3, 63000),
      inductor('L1', 2, 3, 10000000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000000),
    ],
    pots: [],
  },
  simplelchi: {
    plotRange: { min: -100, max: 60, step: 20 },
    name: 'LC high-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      capacitor('C1', 2, 3, 10000),
      inductor('L1', 0, 3, 2500000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [],
  },
  simplelclo: {
    plotRange: { min: -100, max: 60, step: 20 },
    name: 'LC low-pass',
    group: 'Basic filters',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      capacitor('C1', 0, 3, 10000),
      inductor('L1', 2, 3, 2500000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [],
  },
  marshall: {
    plotRange: { min: -60, max: 20, step: 10 },
    name: 'Marshall',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1300),
      resistor('R1', 'R1', 2, 10, 33000),
      capacitor('C1', 2, 11, 470),
      capacitor('C2', 10, 12, 22000),
      capacitor('C3', 10, 13, 22000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Bass', [14, 12], [12, 12], 1000000, 'log'),
      pot('RP2', 'Mid', [0, 13], [13, 14], 25000, 'linear'),
      pot('RP3', 'Treble', [12, 3], [3, 11], 220000, 'linear'),
    ],
  },
  bench: {
    plotRange: { min: -60, max: 20, step: 10 },
    name: 'Bench',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 13000),
      resistor('R1', 'R1', 2, 3, 51000),
      capacitor('C1', 11, 3, 22000),
      capacitor('C2', 13, 3, 6800),
      inductor('L1', 10, 11, 6000000),
      inductor('L2', 12, 3, 20000000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 5100),
    ],
    pots: [
      pot('RP1', 'Bass', [0, 12], [12, 2], 100000, 'log'),
      pot('RP2', 'Mid', [0, 10], [10, 2], 100000, 'log'),
      pot('RP3', 'Treble', [0, 13], [13, 2], 100000, 'log'),
    ],
  },
  vox: {
    plotRange: { min: -80, max: 20, step: 20 },
    name: 'Vox',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 56000),
      resistor('R1', 'R1', 2, 10, 100000),
      resistor('R2', 'R2', 13, 0, 10000),
      capacitor('C1', 2, 11, 47),
      capacitor('C2', 10, 12, 22000),
      capacitor('C3', 10, 13, 22000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 600000),
    ],
    pots: [
      pot('RP1', 'Bass', [13, 12], [0, 13], 1000000, 'logA'),
      pot('RP3', 'Treble', [12, 3], [3, 11], 1000000, 'logA'),
    ],
  },
  james: {
    plotRange: { min: -80, max: 20, step: 20 },
    name: 'James',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 100000),
      resistor('R2', 'R2', 12, 0, 10000),
      resistor('R3', 'R3', 11, 3, 180000),
      capacitor('C1', 10, 11, 470),
      capacitor('C2', 11, 12, 4700),
      capacitor('C3', 2, 13, 330),
      capacitor('C4', 0, 14, 3300),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Bass', [12, 11], [11, 10], 1000000, 'log'),
      pot('RP3', 'Treble', [14, 3], [3, 13], 470000, 'log'),
    ],
  },
  baxandall: {
    plotRange: { min: -60, max: 40, step: 10 },
    name: 'Baxandall',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 100000),
      resistor('R2', 'R2', 12, 0, 100000),
      resistor('R3', 'R3', 11, 3, 100000),
      capacitor('C1', 10, 11, 10000),
      capacitor('C2', 11, 12, 10000),
      capacitor('C3', 3, 13, 1000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Bass', [12, 11], [11, 10], 1000000, 'linear'),
      pot('RP3', 'Treble', [0, 13], [2, 13], 1000000, 'linear'),
    ],
  },
  voigt: {
    plotRange: { min: -70, max: 0, step: 10 },
    name: 'Voigt',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 470000),
      resistor('R2', 'R2', 11, 12, 1000000),
      resistor('R3', 'R3', 11, 13, 220000),
      capacitor('C1', 2, 12, 1000),
      capacitor('C2', 0, 13, 4700),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Bass', [0, 11], [11, 10], 1000000, 'log'),
      pot('RP3', 'Treble', [13, 3], [3, 12], 220000, 'log'),
    ],
  },
  boneray: {
    plotRange: { min: -80, max: 20, step: 20 },
    name: 'Bone Ray',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 0, 10, 470000),
      resistor('R2', 'R2', 2, 11, 470000),
      capacitor('C1', 2, 10, 220),
      capacitor('C2', 11, 12, 1000),
      capacitor('C3', 0, 12, 4700),
      capacitor('C4', 3, 13, 4700),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Tilt', [3, 11], [10, 3], 1000000, 'linear'),
      pot('RP3', 'Mid', [12, 11], [11, 13], 1000000, 'linear'),
    ],
  },
  bandmaster: {
    plotRange: { min: -80, max: 20, step: 20 },
    name: 'Bandmaster',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 220000),
      resistor('R2', 'R2', 0, 12, 22000),
      capacitor('C1', 2, 11, 470),
      capacitor('C2', 10, 12, 10000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP1', 'Bass', [10, 12], [12, 0], 470000, 'logA'),
      pot('RP3', 'Treble', [10, 3], [3, 11], 470000, 'linear'),
    ],
  },
  tubedriver: {
    plotRange: { min: -80, max: 20, step: 20 },
    name: 'Tube Driver',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 22000),
      resistor('R2', 'R2', 13, 0, 22000),
      resistor('R3', 'R3', 3, 12, 220000),
      capacitor('C1', 2, 11, 330),
      capacitor('C2', 10, 12, 100000),
      capacitor('C3', 10, 13, 47000),
      capacitor('C4', 13, 0, 47000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 100000),
    ],
    pots: [
      pot('RP1', 'Bass', [13, 12], [12, 12], 100000, 'log'),
      pot('RP3', 'Treble', [12, 3], [3, 11], 500000, 'log'),
    ],
  },
  marshall18: {
    plotRange: { min: -60, max: 0, step: 10 },
    name: 'Marshall 18W',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 11, 3, 100000),
      capacitor('C1', 2, 10, 10000),
      capacitor('C2', 2, 3, 4700),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP2', 'Tone', [10, 0], [0, 11], 500000, 'linear'),
    ],
  },
  bigmuff: {
    plotRange: { min: -60, max: 20, step: 10 },
    name: 'Big Muff',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 10000),
      resistor('R1', 'R1', 2, 12, 39000),
      resistor('R2', 'R2', 0, 10, 22000),
      capacitor('C1', 2, 10, 3900),
      capacitor('C2', 0, 12, 10000),
      capacitor('C3', 11, 3, 100000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 82000),
    ],
    pots: [
      pot('RP2', 'Tone', [12, 11], [11, 10], 100000, 'linear'),
    ],
  },
  moonlight: {
    plotRange: { min: -50, max: 0, step: 10 },
    name: 'Moonlight',
    group: 'Passive tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 38000),
      resistor('R1', 'R1', 2, 10, 220000),
      resistor('R2', 'R2', 2, 3, 470000),
      resistor('R3', 'R3', 3, 0, 270000),
      capacitor('C1', 11, 3, 250),
      resistor('R99', 'Load resistance (R99)', 3, 0, 1000000),
    ],
    pots: [
      pot('RP2', 'Tone', [0, 11], [11, 10], 500000, 'linear'),
    ],
  },
  pearlod5: {
    plotRange: { min: -30, max: 30, step: 10 },
    name: 'Pearl OD5 band filter',
    group: 'Active tone stacks',
    components: [
      resistor('R98', 'Source resistance (R98)', 1, 2, 1),
      resistor('R1', 'R1', 12, 13, 2200),
      resistor('R2', 'R2', 17, 18, 2200),
      capacitor('C1', 12, 18, 4700),
      capacitor('C2', 15, 0, 68000),
      resistor('R99', 'Load resistance (R99)', 3, 0, 10000),
    ],
    pots: [
      pot('RP1', 'Boost/Cut', [3, 10], [10, 2], 10000, 'linear'),
      pot('RP3', 'Frequency', [13, 13], [15, 13], 100000, 'linear', { lowNodes: [17, 17], highNodes: [15, 17] }),
    ],
    fixed: [
      'XOPAMP1 10 12 18 OPAMP1',
      'RD1 18 21 22K',
      'RD2 10 20 22K',
      'RD3 21 0 22K',
      'RD4 20 22 22K',
      'XOPAMP2 21 20 22 OPAMP1',
      'RS1 2 30 10K',
      'RS2 22 30 10K',
      'RS3 30 3 10K',
      'XOPAMP3 0 30 3 OPAMP1',
    ],
    model: singlePoleOpAmp,
  },
};

export const tapers = { linear: 'Linear', log: 'Log', logA: 'Log A', reverse: 'Reverse log', s: 'S taper' };
export const defaultTaperSettings = Object.freeze({ algorithm: 'midpoint', log: 0.12, logA: 0.25, reverseLog: 0.88 });

function taperFraction(taper, x, algorithm, factors) {
  if (taper === 'linear') return x;
  if (taper === 's') {
    return x < 0.5
      ? taperFraction('log', 2 * x, algorithm, factors) / 2
      : 1 - taperFraction('log', 2 - 2 * x, algorithm, factors) / 2;
  }
  if (algorithm === 'legacy') {
    if (taper === 'reverse') return 1 - 99 ** (1 - x) / 99;
    return 99 ** (taper === 'logA' ? Math.sqrt(x) : x) / 99;
  }
  if (x === 0 || x === 1) return x;
  const midpoint = factors[taper === 'reverse' ? 'reverseLog' : taper];
  if (midpoint > 0.499 && midpoint < 0.501) return x;
  const base = (1 / (midpoint < 0.01 ? 0.001 : midpoint) - 1) ** 2;
  const scale = 1 / (base - 1);
  return scale * base ** x - scale;
}

export function splitPot(resistance, position, taper, algorithm, factors = defaultTaperSettings) {
  const low = Math.trunc(resistance * taperFraction(taper, position / 99, algorithm, factors));
  return [low, resistance - low];
}

export function createCircuit(id) {
  return { ...structuredClone(circuits[id]), catalogueId: id, taperSettings: { ...defaultTaperSettings } };
}

const spiceSuffix = { pF: 'p', 'µH': 'u' };
const minimumSegment = 1; // ohms

export function makeDeck(circuit, algorithm = circuit.taperSettings.algorithm) {
  const lines = ['ToneStack AC analysis', 'VIN 0 1 DC 0 AC 1'];
  for (const { id, from, to, value, unit } of circuit.components) {
    lines.push([id, from, to, value + (spiceSuffix[unit] ?? '')].join(' '));
  }
  for (const { id, lowNodes, highNodes, resistance, position, taper, gang } of circuit.pots) {
    // ngspice sets a resistor below 1e-12 ohm to 1e-12 and reports a singular matrix, which gives
    // wrong responses at the end stops. A real wiper has a few ohms of contact resistance anyway.
    const [low, high] = splitPot(resistance, position, taper, algorithm, circuit.taperSettings)
      .map(value => Math.max(value, minimumSegment));
    const segments = [['LO', lowNodes, low], ['HI', highNodes, high]];
    if (gang) segments.push(['LO2', gang.lowNodes, low], ['HI2', gang.highNodes, high]);
    for (const [suffix, nodes, value] of segments) {
      // Qt's self-connected segments make no contribution to the circuit.
      if (nodes[0] !== nodes[1]) lines.push([id + suffix, ...nodes, value].join(' '));
    }
  }
  return [...lines, ...(circuit.fixed ?? []), ...(circuit.model ?? []), '.save v(3)', '.ac dec 40 10 100k', '.end', ''].join('\n');
}

// Round evenly spaced positions on the same integer scale as the circuit controls.
export function sweepPositions(from, to, count) {
  if (![from, to, count].every(Number.isInteger) || from < 0 || to > 99 ||
      to <= from || count < 2 || count > 12 || count > to - from + 1) {
    throw new Error('Choose an ascending range from 0 to 99 with 2–12 distinct positions.');
  }
  return Array.from({ length: count }, (_, index) => Math.round(from + (to - from) * index / (count - 1)));
}
