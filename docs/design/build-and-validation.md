# Browser build and validation

The interactive circuit view loads the model-free EEcircuit wrapper and a
separate ngspice WebAssembly file using relative URLs. The build copies the
browser files, engine, licence notices and corresponding source into
`dist/`. The preview serves that build under `/tonestack-2/` on loopback.
See the [engine build](model-free-engine.md) for the pinned inputs and
[browser release verification](browser-release.md) for the current matrix.

## RC reference

The [Qt numerical test](https://github.com/perspective-amplification/tonestack/blob/de4dfc9f0b2934e71c24134d8dd1e4ab0981de8e/tests/tst_numerical.cpp) uses the catalogue's applied values. The source is −1 V at node 1, the series resistance is 160,001 Ω (1 Ω source resistance plus 160 kΩ), and the output has a 10 MΩ load in parallel with C1. The two cases use 1,000 pF and 2,200 pF.

For each AC sweep the browser checks all 161 logarithmically spaced frequencies from 10 Hz to 100 kHz at 40 points per decade. The relative frequency tolerance is `1e-10`. Both real and imaginary components of V(3) are compared with the analytical response used by Qt, with a complex voltage error bound of `1e-8 + 2e-5 × |reference|` volts.

## Initial RC validation

Ran `npm ci --ignore-scripts --no-audit --no-fund --offline`, `npm run build` and the preview script (`node scripts/preview.mjs`). Opened the preview subpath in headless Chrome 158.0.8127.108. The engine identified itself as ngspice 45.2, built 24 October 2026.

| C1 | Samples passing | Maximum complex voltage error | Maximum relative frequency error |
| --- | ---: | ---: | ---: |
| 1,000 pF | 161/161 | 4.460e-16 V | 1.332e-15 |
| 2,200 pF | 161/161 | 5.555e-16 V | 1.332e-15 |

This check uses the analytical expectation in the Qt test source. The Qt executable and physical hardware were outside this validation run.

## Interactive circuit view

The circuit selector lists thirteen passive tone stacks, the Pearl OD5 active
filter and then seven basic filters. The page opens on the first entry, the
Fender tone stack, unless a link selects another circuit. The topologies and applied values come from the
[Qt source catalogue and circuit decks](https://github.com/perspective-amplification/tonestack/tree/de4dfc9f0b2934e71c24134d8dd1e4ab0981de8e/circuits).
Component values are in whole ohms, picofarads or microhenries, following the Qt component adapters. Fender exposes position (0–99),
resistance and taper for Bass, Mid and Treble, plus a per-circuit midpoint or legacy
taper algorithm. The browser uses Qt’s default midpoint factors and integer pot
splits. Each pot segment is at least 1 Ω, so the end stops (positions 0 and 99)
never pass a zero-ohm resistor to ngspice. A zero-ohm segment gave wrong
responses at the end stops. In a host check, every circuit with pots simulated all 161 samples with all pots
at 0 and at 99. Circuit edits
are kept in memory while switching circuits. Reset restores the selected circuit’s
components and pot settings.

Edits are debounced. One simulation runs at a time, and a newer edit invalidates
older results. The canvas plots V(3) magnitude in decibels over a logarithmic
frequency axis with a fixed dB range per circuit. The published catalogue defaults
and combinations of control positions 0, 10, 49, 90 and 99 informed the ranges.
LC filters have a −100 to +60 dB range and Pearl OD5 has a −30 to +30 dB range.
Extreme nulls or edited component values can fall outside the bounds. The trace
is clipped to the axes and the status indicates when any sample falls outside.

The grid and trace use separate canvases. The grid redraws on resize or circuit
change. Edits keep the selected circuit’s last valid trace visible while the
next sweep runs. In headless Chrome, a deliberately delayed sweep confirmed
that rapid edits preserved the trace, skipped grid redraws and discarded stale
results. The fixed-range checks also run with `npm test`.

## Fender validation

The Qt suite sets all three controls to the same position and uses linear tapers.
The browser tests compare V(3) with an independent nodal solution derived from
that reference topology and use the same sweep and tolerances as the RC tests.

| Linear position | Samples passing | Maximum complex voltage error |
| --- | ---: | ---: |
| 10 | 161/161 | 1.931e-16 V |
| 49 | 161/161 | 2.083e-15 V |
| 90 | 161/161 | 3.793e-15 V |

Ran `npm test` (seven host tests) and `npm run build`. In headless Chrome
158.0.8127.108, ran the same three Fender comparisons through the built browser
modules at the preview subpath. Also exercised circuit switching, component
edits and invalid input, rapid pot changes, taper algorithm selection, resetting,
and a 390-pixel viewport. The desktop Qt executable was outside this run.

## Catalogue and Pearl OD5 validation

The Pearl deck embeds a single-pole OPAMP1 subcircuit derived from the Qt circuit
and numerical reference. Its three instances have finite input resistance,
open-loop gain and bandwidth, and nonzero output resistance. One Frequency
control applies the same split to both gangs. The browser catalogue contains
circuit data and does not ship Qt diagrams or help assets.

The Pearl reference stamps the three op-amps as frequency-dependent Thévenin
equivalents in an independent nodal solver. Boost/Cut and Frequency are both
linear at each Qt test position. All frequency and complex-voltage tolerances
are the same as in the RC comparison.

| Linear position | Samples passing | Maximum complex voltage error |
| --- | ---: | ---: |
| 10 | 161/161 | 7.829e-11 V |
| 49 | 161/161 | 4.627e-13 V |
| 90 | 161/161 | 4.843e-11 V |

Ran `npm test` (32 host tests) and `npm run build`. The host tests cover every
catalogue default and compare the LC low-pass sweep with an analytical reference
to check its inductance scale and resonant gain. Headless Chrome 158.0.8127.108
plotted all 21 catalogue entries, redrew after LC inductance and Pearl Frequency
edits, and passed the three Pearl baseline comparisons through the built browser
modules. The desktop Qt executable was outside this run.

## Sweeps and comparisons

A potentiometer sweep overlays 2–12 evenly distributed integer positions in the
selected 0–99 interval. The sweep holds all other components and controls fixed.
Both gangs follow the selected position on a ganged control. Sweeps share the
serial simulator with live responses. A circuit edit or switch invalidates the
sweep so obsolete results cannot change the plot. Clearing a sweep removes its
overlays. The live trace and fixed grid remain visible during a sweep.

Saving a named comparison captures the last successful response for the
current settings. While a live response is pending or has failed, saving is
disabled. A comparison stores the samples, circuit ID, component and
potentiometer settings, and taper algorithm. Restore selects that circuit,
copies the saved settings into the live controls, and runs a fresh response.
Recolour and Delete affect only the comparison. Saved curves overlay the
currently selected circuit's axes and are clipped at those axes. The 256
comparisons are available in memory during the browser session.

Ran `npm test` (34 host tests) and `npm run build`. Headless Chrome exercised
sweep position labels, invalid ranges, ganged controls, the fixed grid,
clearing and cancelling sweeps, saving and recolouring a comparison, restoring
its settings across circuits, and deleting it.

## Configuration files

Export downloads the selected circuit as version 1 ToneStack 2 JSON
(`.tonestack.json`). It stores the catalogue identifier and display name,
editable component values, pot names, resistances, positions and tapers,
and the taper algorithm and midpoint factors. Imported configurations are
separate editable entries. Reset returns an imported entry to its loaded
values and a built-in circuit to its defaults.

The browser imports unversioned catalogues and Qt v1/v2 files with a top-level
`circuits` array. It recognises built-in circuits by the deck basename in the
Qt source reference and uses the browser topology. It reads component arrays
by position and keeps the Qt units (ohms, picofarads and microhenries).
Missing pot positions use 49. A file without taper settings inherits the
selected settings at import time. A mixed catalogue imports supported entries
and reports skipped entries.

Custom external decks, commands and images are outside the configuration
format. The browser uses its fixed plot ranges. Each export contains settings
for one circuit. Sweep overlays and comparison traces remain session data.

Ran `npm test` (37 host tests) and `npm run build`. In headless Chrome,
downloaded an edited Pearl configuration and imported it after reloading.
The component and pot values, taper factor and plot matched. Chrome also
imported the original seven-entry Qt basic catalogue and a Qt v2 Pearl
configuration, and rejected an unsupported deck while preserving the selected
circuit. The host test compared all 161 complex samples before and after
serialising an imported Pearl configuration.

## Links

The query string can select a circuit and override its defaults. Link
settings apply on page load only, and the page does not rewrite its address
while you edit.

| Parameter | Value | Example |
| --- | --- | --- |
| `circuit` | Catalogue identifier, such as `fender`, `marshall` or `rc` | `circuit=vox` |
| Component identifier | Value in schematic notation or base units | `R1=4k7`, `C2=22n` |
| Pot identifier or label | Position from 0 to 99 | `RP3=72`, `treble=72` |
| `<pot>.resistance` | Resistance in schematic notation or ohms | `RP1.resistance=1M` |
| `<pot>.taper` | `linear`, `log`, `logA`, `reverse` or `s` | `RP2.taper=log` |
| `algorithm` | `midpoint` or `legacy` | `algorithm=legacy` |
| `log`, `logA`, `reverseLog` | Midpoint factor from 0 to 1 | `logA=0.2` |

Identifiers and labels are case-insensitive. Without `circuit` the settings
apply to the Fender tone stack. Common tracking parameters (`utm_*`,
`fbclid`, `gclid`, `dclid`, `msclkid`, `twclid`, `igshid`, `mc_cid`,
`mc_eid`, `_ga`, `_gl` and `ref`) are dropped silently. Other unknown
parameters and invalid values are ignored and listed beside the
configuration actions. **Copy link** writes the
catalogue identifier and only the values that differ from the catalogue
defaults. For an imported configuration, names and pot labels are omitted.

Ran `npm test` (43 host tests) and `npm run build`. In the Claude desktop
browser (Chromium) on the loopback preview, a Marshall link with a component
value, a pot position by label, a taper, the legacy algorithm and an unknown
parameter applied the valid settings, reported the unknown one and simulated
without console errors. Copy link then produced a link with the changed values
only. Other browsers were not checked.

## Interface style

ToneStack 2 uses the Perspective web app tokens and brand mark. Light is
the initial theme. A preference for Light, Dark or System is held locally,
and the plot canvas stays white. Component and pot resistance fields accept
schematic notation and whole values in the catalogue units on their labels.
The simulator and configuration files continue to use the integer base units.
