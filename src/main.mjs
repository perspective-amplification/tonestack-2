// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

import { circuits, createCircuit, makeDeck, sweepPositions, tapers } from './circuits.mjs';
import { SweepSimulator } from './simulation.mjs';
import { readConfiguration, writeConfiguration } from './configuration.mjs';
import { drawGrid, drawTraces } from './plot.mjs';
import { formatComponentValue, parseComponentValue } from './component-values.mjs';
import { readLink, writeLink } from './links.mjs';

const selector = document.querySelector('#circuit');
const algorithm = document.querySelector('#algorithm');
const factors = [...document.querySelectorAll('[data-factor]')];
const form = document.querySelector('#settings');
const plot = document.querySelector('#plot');
const grid = document.querySelector('#plot-grid');
const status = document.querySelector('#status');
const sweepForm = document.querySelector('#sweep-form');
const sweepPot = document.querySelector('#sweep-pot');
const sweepButton = document.querySelector('#run-sweep');
const sweepClear = document.querySelector('#clear-sweep');
const sweepStatus = document.querySelector('#sweep-status');
const sweepLegend = document.querySelector('#sweep-legend');
const comparisonForm = document.querySelector('#comparison-form');
const comparisonName = document.querySelector('#comparison-name');
const comparisonSave = document.querySelector('#save-comparison');
const comparisonList = document.querySelector('#comparisons');
const comparisonStatus = document.querySelector('#comparison-status');
const theme = document.querySelector('#theme');
const themeChoices = ['light', 'dark', 'auto'];
const ink = getComputedStyle(document.documentElement).getPropertyValue('--pa-ink').trim();
const amber = getComputedStyle(document.documentElement).getPropertyValue('--pa-amber').trim();
const traceDashes = [[], [7, 4], [2, 3], [8, 3, 2, 3]];
const comparisonColours = [0.7, 0.5, 0.32].map(weight => {
  const channels = [1, 3, 5].map(index => {
    const low = Number.parseInt(ink.slice(index, index + 2), 16);
    const high = Number.parseInt(amber.slice(index, index + 2), 16);
    return Math.round(low + weight * (high - low)).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
});
const maxComparisons = 256;
const comparisons = [];
let sweepTraces = [];
let sweepJob;
let sweepRevision = 0;
let nextColour = 0;
const simulator = new SweepSimulator();
const settings = Object.fromEntries(Object.keys(circuits).map(id => [id, createCircuit(id)]));
const lastValid = new Map();
let revision = 0;
let pending;
let busy = false;
let debounce;

const groups = new Map();
for (const [id, { name, group }] of Object.entries(circuits)) {
  if (!groups.has(group)) {
    const options = document.createElement('optgroup');
    options.label = group;
    groups.set(group, options);
    selector.append(options);
  }
  groups.get(group).append(new Option(name, id));
}
// List the tone stacks first and keep the basic filters at the end.
if (groups.has('Basic filters')) selector.append(groups.get('Basic filters'));
selector.selectedIndex = 0;

function escapeMarkup(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

function renderControls() {
  const circuit = settings[selector.value];
  algorithm.value = circuit.taperSettings.algorithm;
  for (const input of factors) input.value = circuit.taperSettings[input.dataset.factor];
  document.querySelector('#circuit-title').textContent = circuit.name;
  document.querySelector('#pot-section').hidden = !circuit.pots.length;
  document.querySelector('#sweep-section').hidden = !circuit.pots.length;
  const previousPot = sweepPot.value;
  sweepPot.replaceChildren(...circuit.pots.map(({ id, label }) => new Option(label, id)));
  if (circuit.pots.some(({ id }) => id === previousPot)) sweepPot.value = previousPot;
  document.querySelector('#components').innerHTML = circuit.components.map(({ id, label, unit, value }) => `
    <label class="component" for="${id}">${label} (${unit})
      <input class="pa-input pa-value" id="${id}" data-unit="${unit}"
        required value="${formatComponentValue(value, unit)}" aria-label="${label} (${unit})" aria-describedby="component-hint ${id}-error">
      <span id="${id}-error" class="pa-error" hidden></span>
    </label>`).join('');
  document.querySelector('#pots').innerHTML = circuit.pots.map(pot => `
    <fieldset class="pot">
      <legend>${escapeMarkup(pot.label)}${pot.gang ? ' (ganged)' : ''}</legend>
      <label class="position" for="${pot.id}-position">Position
        <input type="range" id="${pot.id}-position" min="0" max="99" value="${pot.position}"
          aria-label="${escapeMarkup(pot.label)} position">
        <output class="pa-value" for="${pot.id}-position">${pot.position}</output>
      </label>
      <div class="pot-details">
        <label>Resistance (Ω)<input class="pa-input pa-value" id="${pot.id}-resistance" data-unit="Ω"
          required value="${formatComponentValue(pot.resistance, 'Ω')}" aria-label="${escapeMarkup(pot.label)} resistance (Ω)" aria-describedby="component-hint ${pot.id}-resistance-error">
          <span id="${pot.id}-resistance-error" class="pa-error" hidden></span></label>
        <label>Taper<select class="pa-select" id="${pot.id}-taper" aria-label="${escapeMarkup(pot.label)} taper">${Object.entries(tapers)
          .map(([id, name]) => `<option value="${id}" ${id === pot.taper ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
      </div>
    </fieldset>`).join('');
}

function setStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
  status.classList.toggle('pa-note--error', state === 'error');
  updateTraceActions();
}

function scheduleSweep() {
  const version = ++revision;
  clearTimeout(debounce);
  pending = undefined;
  clearSweep();

  if (!form.checkValidity()) {
    setStatus('error', factors.some(input => !input.validity.valid)
      ? 'Enter a taper factor from 0 to 1.'
      : 'Enter a component value from 1 to 2,147,483,647 in its base unit, or use schematic notation.');
    return;
  }
  const circuitId = selector.value;
  setStatus('running', lastValid.has(circuitId)
    ? 'Calculating response… Showing the previous sweep.'
    : 'Calculating response…');
  const deck = makeDeck(settings[circuitId]);
  debounce = setTimeout(() => {
    pending = { version, circuitId, deck };
    void runPending();
  }, 85);
}

async function runPending() {
  if (busy) return;
  busy = true;
  try {
    while (pending || sweepJob) {
      if (!pending) {
        const watchdog = setTimeout(() => {
          if (sweepJob) sweepStatus.textContent = 'The sweep is taking too long. Reload the page to restart the simulator.';
        }, 15000);
        try {
          await runPotSweep(sweepJob);
        } finally {
          clearTimeout(watchdog);
        }
        continue;
      }
      const { version, circuitId, deck } = pending;
      pending = undefined;
      const watchdog = setTimeout(() => {
        if (status.dataset.state === 'running') setStatus('error', 'The simulator is taking too long. Reload the page to restart it.');
      }, 15000);
      try {
        const result = await simulator.run(deck);
        if (version !== revision) continue;
        lastValid.set(circuitId, result);
        const outside = redrawTraces();
        setStatus('ready', outside
          ? '161 points · 10 Hz to 100 kHz · Some values fall outside the displayed dB range.'
          : '161 points · 10 Hz to 100 kHz');
      } catch (error) {
        if (version === revision) setStatus('error', 'Simulation failed. ' + error.message);
      } finally {
        clearTimeout(watchdog);
      }
    }
  } finally {
    busy = false;
  }
}

function updateTraceActions() {
  const ready = status.dataset.state === 'ready';
  sweepButton.disabled = !ready || Boolean(sweepJob);
  comparisonSave.disabled = !ready || comparisons.length >= maxComparisons;
  sweepClear.hidden = !sweepJob && !sweepTraces.length;
}

function redrawTraces() {
  const id = selector.value;
  return drawTraces(plot, settings[id].plotRange, [
    ...comparisons, ...sweepTraces,
    { samples: lastValid.get(id) ?? [], colour: ink, width: 2.5 },
  ]);
}

function clearSweep() {
  const hadTraces = sweepTraces.length > 0;
  sweepRevision++;
  sweepJob = undefined;
  sweepTraces = [];
  sweepLegend.replaceChildren();
  sweepStatus.textContent = '';
  updateTraceActions();
  if (hadTraces) redrawTraces();
}

function numberInput(id) {
  return document.querySelector('#' + id).valueAsNumber;
}

sweepForm.addEventListener('submit', event => {
  event.preventDefault();
  if (sweepButton.disabled) return;
  try {
    const positions = sweepPositions(numberInput('sweep-from'), numberInput('sweep-to'), numberInput('sweep-count'));
    const circuit = structuredClone(settings[selector.value]);
    const pot = circuit.pots.find(({ id }) => id === sweepPot.value);
    sweepJob = {
      version: ++sweepRevision,
      label: pot.label,
      cases: positions.map((position, index) => {
        pot.position = position;
        return {
          position,
          colour: comparisonColours[index % comparisonColours.length],
          dash: traceDashes[index % traceDashes.length],
          deck: makeDeck(circuit),
        };
      }),
    };
    updateTraceActions();
    void runPending();
  } catch (error) {
    sweepStatus.textContent = error.message;
  }
});
sweepClear.addEventListener('click', clearSweep);

async function runPotSweep({ version, label, cases }) {
  const traces = [];
  try {
    for (const { position, colour, dash, deck } of cases) {
      // Let the browser display progress and handle edits between simulations.
      sweepStatus.textContent = 'Sweeping ' + label + ' · ' + (traces.length + 1) + ' / ' + cases.length;
      await new Promise(resolve => setTimeout(resolve, 0));
      if (version !== sweepRevision) return;
      traces.push({ position, colour, dash, samples: await simulator.run(deck) });
      if (version !== sweepRevision) return;
    }
    sweepTraces = traces;
    sweepLegend.replaceChildren(...traces.map(({ position, colour, dash }) => {
      const item = document.createElement('li');
      item.append(createSwatch(colour, dash), String(position));
      return item;
    }));
    const outside = redrawTraces();
    sweepStatus.textContent = label + ' · ' + traces.length + ' traces' +
      (outside ? ' · Some values fall outside the displayed dB range.' : '');
  } catch (error) {
    if (version === sweepRevision) sweepStatus.textContent = 'Sweep failed. ' + error.message;
  } finally {
    if (version === sweepRevision) {
      sweepJob = undefined;
      updateTraceActions();
    }
  }
}

function restoreComparison(comparison) {
  const { circuitId, circuit, samples } = comparison;
  selector.value = circuitId;
  settings[circuitId] = structuredClone(circuit);
  lastValid.set(circuitId, samples);
  renderControls();
  scheduleSweep();
  redrawPlot();
  comparisonStatus.textContent = 'Restored ' + comparison.name + '.';
}

function drawSwatch(swatch, colour, dash) {
  const context = swatch.getContext('2d');
  context.clearRect(0, 0, swatch.width, swatch.height);
  context.strokeStyle = colour;
  context.lineWidth = 2;
  context.setLineDash(dash);
  context.beginPath();
  context.moveTo(0, 4);
  context.lineTo(swatch.width, 4);
  context.stroke();
}

function createSwatch(colour, dash) {
  const swatch = document.createElement('canvas');
  swatch.className = 'swatch';
  swatch.width = 24;
  swatch.height = 8;
  swatch.setAttribute('aria-hidden', 'true');
  drawSwatch(swatch, colour, dash);
  return swatch;
}

function addComparisonRow(comparison) {
  const item = document.createElement('li');
  const details = document.createElement('div');
  details.className = 'comparison-details';
  const name = document.createElement('strong');
  name.textContent = comparison.name;
  const circuit = document.createElement('span');
  circuit.className = 'comparison-circuit';
  circuit.textContent = comparison.circuit.name;
  const swatch = createSwatch(comparison.colour, comparison.dash);
  details.append(swatch, ' ', name, circuit);
  const colour = document.createElement('input');
  colour.type = 'color';
  colour.className = 'pa-input';
  colour.value = comparison.colour;
  colour.setAttribute('aria-label', 'Colour for ' + comparison.name);
  colour.addEventListener('input', () => {
    comparison.colour = colour.value;
    drawSwatch(swatch, comparison.colour, comparison.dash);
    redrawTraces();
  });

  const restore = document.createElement('button');
  restore.type = 'button';
  restore.className = 'pa-btn';
  restore.textContent = 'Restore settings';
  restore.setAttribute('aria-label', 'Restore settings for ' + comparison.name);
  restore.addEventListener('click', () => restoreComparison(comparison));

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'pa-btn pa-btn--danger';
  remove.textContent = 'Delete';
  remove.setAttribute('aria-label', 'Delete ' + comparison.name);
  remove.addEventListener('click', () => {
    const next = item.nextElementSibling ?? item.previousElementSibling;
    comparisons.splice(comparisons.indexOf(comparison), 1);
    item.remove();
    redrawTraces();
    updateTraceActions();
    comparisonStatus.textContent = 'Deleted ' + comparison.name + '.';
    (next?.querySelector('button') ?? comparisonName).focus();
  });
  item.append(details, colour, restore, remove);
  comparisonList.append(item);
}

comparisonForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = comparisonName.value.trim();
  if (comparisonSave.disabled) return;
  if (!name) {
    comparisonStatus.textContent = 'Enter a name for the comparison.';
    return;
  }

  const circuitId = selector.value;
  const comparison = {
    name,
    circuitId,
    circuit: structuredClone(settings[circuitId]),
    samples: lastValid.get(circuitId),
    colour: comparisonColours[nextColour % comparisonColours.length],
    dash: traceDashes[Math.floor(nextColour++ / comparisonColours.length) % traceDashes.length],
  };
  comparisons.push(comparison);
  addComparisonRow(comparison);
  comparisonName.value = '';
  comparisonStatus.textContent = 'Saved ' + name + '.';
  redrawTraces();
  updateTraceActions();
});

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', ({ target }) => {
  const circuit = settings[selector.value];
  if (target === algorithm) circuit.taperSettings.algorithm = target.value;
  if (target.dataset.factor) circuit.taperSettings[target.dataset.factor] = target.valueAsNumber;
  const component = circuit.components.find(({ id }) => target.id === id);
  const value = target.dataset.unit ? parseComponentValue(target.value, target.dataset.unit) : target.valueAsNumber;
  if (target.dataset.unit) {
    target.setCustomValidity(Number.isFinite(value) ? '' : 'Enter a valid component value.');
    target.setAttribute('aria-invalid', String(!target.validity.valid));
    const error = document.getElementById(target.id + '-error');
    error.textContent = target.validationMessage;
    error.hidden = target.validity.valid;
  }
  if (component && target.validity.valid) component.value = value;
  const pot = circuit.pots.find(({ id }) => target.id.startsWith(id + '-'));
  if (pot) {
    const property = target.id.slice(pot.id.length + 1);
    if (target.validity.valid) pot[property] = property === 'taper' ? target.value : value;
    if (property === 'position') target.nextElementSibling.value = target.value;
  }
  scheduleSweep();
});

form.addEventListener('change', ({ target }) => {
  if (target.dataset.unit && target.validity.valid) {
    target.value = formatComponentValue(parseComponentValue(target.value, target.dataset.unit), target.dataset.unit);
  }
});

function redrawPlot() {
  const id = selector.value;
  drawGrid(grid, settings[id].plotRange);
  redrawTraces();
}

const configurationFile = document.querySelector('#configuration-file');
const configurationStatus = document.querySelector('#configuration-status');
const importedDefaults = new Map();
let importRequest = 0;
let importedGroup;

function selectCircuit(id) {
  selector.value = id;
  renderControls();
  scheduleSweep();
  redrawPlot();
}

configurationFile.addEventListener('change', async () => {
  const file = configurationFile.files[0];
  if (!file) return;
  const request = ++importRequest;
  const inheritedTapers = { ...settings[selector.value].taperSettings };
  try {
    if (file.size > 1024 * 1024) throw new Error('Choose a configuration file up to 1 MiB.');
    const contents = await file.text();
    if (request !== importRequest) return;
    const { entries, skipped } = readConfiguration(contents, inheritedTapers);
    if (!importedGroup) {
      importedGroup = document.createElement('optgroup');
      importedGroup.label = 'Imported configurations';
      selector.append(importedGroup);
    }
    const ids = entries.map(circuit => {
      const id = 'imported-' + importedDefaults.size;
      importedDefaults.set(id, structuredClone(circuit));
      settings[id] = circuit;
      importedGroup.append(new Option(circuit.name, id));
      return id;
    });
    selectCircuit(ids[0]);
    const skippedMessage = skipped.length
      ? ' Skipped ' + skipped.length + ': ' + skipped.slice(0, 3).join('; ') + (skipped.length > 3 ? '…' : '.')
      : '';
    configurationStatus.textContent = 'Imported ' + ids.length + (ids.length === 1 ? ' configuration.' : ' configurations.') + skippedMessage;
  } catch (error) {
    if (request === importRequest) configurationStatus.textContent = 'Import failed. ' + error.message;
  } finally {
    if (request === importRequest) configurationFile.value = '';
  }
});

document.querySelector('#export-configuration').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  const circuit = settings[selector.value];
  const blob = new Blob([writeConfiguration(circuit)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = (circuit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tonestack') + '.tonestack.json';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  configurationStatus.textContent = 'Exported ' + circuit.name + '.';
});

document.querySelector('#copy-link').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  const circuit = settings[selector.value];
  const url = new URL(writeLink(circuit), location.href).href;
  const note = importedDefaults.has(selector.value) ? ' Imported names and labels are not included.' : '';
  try {
    await navigator.clipboard.writeText(url);
    configurationStatus.textContent = 'Copied a link to ' + circuit.name + '.' + note;
  } catch {
    configurationStatus.textContent = 'Copy this link: ' + url;
  }
});

selector.addEventListener('change', () => selectCircuit(selector.value));
document.querySelector('#reset').addEventListener('click', () => {
  const id = selector.value;
  settings[id] = importedDefaults.has(id) ? structuredClone(importedDefaults.get(id)) : createCircuit(id);
  renderControls();
  scheduleSweep();
});
function applyTheme(choice) {
  const mode = themeChoices.includes(choice) ? choice : 'light';
  document.documentElement.dataset.theme = mode;
  theme.value = mode;
}

try {
  applyTheme(localStorage.getItem('tonestack-theme'));
} catch {
  applyTheme('light');
}
theme.addEventListener('change', () => {
  applyTheme(theme.value);
  try {
    localStorage.setItem('tonestack-theme', theme.value);
  } catch {
    // The current view still works when storage is unavailable.
  }
});
const link = readLink(location.search, selector.value);
if (link) {
  selector.value = link.circuitId;
  settings[link.circuitId] = link.circuit;
  if (link.ignored.length) {
    configurationStatus.textContent = 'Ignored link settings: ' + link.ignored.slice(0, 3).map(item => item.slice(0, 60)).join(', ') +
      (link.ignored.length > 3 ? '…' : '.');
  }
}
new ResizeObserver(redrawPlot).observe(grid);
void document.fonts.ready.then(redrawPlot);
renderControls();
scheduleSweep();
