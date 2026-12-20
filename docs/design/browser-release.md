# Browser releases

GitHub Pages serves a pinned release ZIP, not the `main` branch. Each
release below records what changed and how it was checked.

## v0.3.2

Each pot segment is at least 1 Ω, so the end stops (positions 0 and 99) no
longer pass a zero-ohm resistor to ngspice. See
[interactive circuit view](build-and-validation.md#interactive-circuit-view).

The simulator files are byte-identical to v0.2.0. From a clean checkout,
`npm ci --ignore-scripts`, `npm test` (45 host tests passed) and
`npm run build` succeeded on Windows with Node.js 26.14.0. A host check
simulated every circuit with pots at positions 0 and 99 (30 sweeps), each
with 161 finite samples. In the Claude desktop built-in browser (Chromium)
on `npm run preview`, a Fender link with Bass and Mid at 0 and Treble at 99
simulated without errors, and the selector order, tracking-parameter
handling and `application/wasm` type were checked. End-stop responses were
not compared with an independent reference. Firefox, WebKit and the public
site were not checked before release.

## v0.3.1

Links drop common tracking parameters, such as `utm_*` and `fbclid`,
instead of reporting them as ignored settings. See
[links](build-and-validation.md#links) for the full list.

The simulator files are byte-identical to v0.2.0. From a clean checkout,
`npm ci --ignore-scripts`, `npm test` (44 host tests passed) and
`npm run build` succeeded on Windows with Node.js 26.14.0. In the Claude
desktop built-in browser (Chromium) on `npm run preview`, a Big Muff link
with `utm_source`, `fbclid` and an unknown parameter reported only the
unknown one. The selector order, Copy link, the simulation and the
`application/wasm` type were also checked. Firefox, WebKit and the public
site were not checked before release.

## v0.3.0

The circuit selector lists the passive tone stacks, Pearl OD5 and then the
basic filters, so the page opens on the Fender tone stack. Query-string links
select a circuit and override its settings, and **Copy link** writes one. See
[links](build-and-validation.md#links) for the parameters.

The simulator files (`spice.wasm`, `spice.mjs`, `eecircuit-engine.mjs`,
`engine-build.txt` and the engine source archive) are byte-identical to
v0.2.0. From a clean checkout, `npm ci --ignore-scripts`, `npm test`
(43 host tests passed) and `npm run build` succeeded on Windows with
Node.js 26.14.0. The build was served by `npm run preview` and opened in
the Claude desktop built-in browser (Chromium). The selector order, a Pearl
OD5 link, Copy link, an RC simulation and the `application/wasm` type were
checked. Firefox, WebKit and the public site were not checked for v0.3.0.

## v0.2.0

v0.2.0 adopted the shared Perspective Amplification branding, themes and
schematic notation. Chrome, Firefox and Playwright WebKit passed the
workflow checks and all 1,288 Qt baseline samples per browser.

## v0.1.0

The checks below were recorded for v0.1.0.

### Browser verification

The production build was served under `/tonestack-2/` on Windows. The
same automated workflow ran in installed Chrome and the Firefox and WebKit
builds from Playwright 1.66.0.

| Browser | Version | Workflow result |
| --- | --- | --- |
| Chrome (Chromium) | 158.0.8127.108 | Passed |
| Playwright Firefox | 162.0 | Passed |
| Playwright WebKit | 27.2 | Passed |

The checks covered catalogue loading, RC and Pearl component changes, keyboard
navigation and a Fender slider edit, labelled axes, fixed-grid pot sweeps,
comparison save/recolour/restore/delete, configuration download and reimport
after reload, import of the original seven-entry Qt basic catalogue, and
horizontal overflow at a 390-pixel viewport. Explicit labels for the circuit,
taper algorithm, sweep control and file input keep those control names concise.

On the model-free build, each browser also passed all 1,288 complex-voltage
samples across eight RC, Fender and Pearl cases using the Qt numerical
references. The browser runtime registered no model cards. WebKit required
the import control to retain the selected file until its asynchronous read
completed.

The 38 host tests include RC, Fender and Pearl comparisons against the Qt
numerical references, and runtime checks of all 21 catalogue entries. The original desktop Qt Debug suite passed 8/8 and its Release numerical test passed. See
[build and validation](build-and-validation.md) for the tolerances.

### GitHub Pages for v0.1.0

All 21 files served by Pages matched the release ZIP byte for byte. The
public WebAssembly file was served as `application/wasm`. Chrome,
Firefox and Playwright WebKit each passed the public workflow and all
1,288 Qt baseline samples. Native Safari on macOS and iOS was not tested.

## Build and serve

From a clean checkout, first [build the pinned model-free simulator](model-free-engine.md). Then run with Node.js 22 or later and npm:

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

The application is served locally at <http://127.0.0.1:4173/tonestack-2/>.
The build copies the application, licence, simulator and corresponding
source and notices to `dist/`. Static hosting can serve the contents at
the root or at a subpath ending in `/`. Serve the modules as JavaScript
and `vendor/spice.wasm` as `application/wasm`. Preserve the paths and keep
the source archive and notices accessible alongside the binary.

## Publishing to GitHub Pages

[The public site](https://perspective-amplification.github.io/tonestack-2/)
serves the release ZIP named in `.github/workflows/pages.yml`. The manually
dispatched workflow downloads that asset, checks its SHA-256 and verifies
that both source archives and the licence notices are present before
deploying. Running the workflow redeploys the pinned release. To publish a
new version:

1. Bump the version in `package.json` and `package-lock.json` and update
   the release links and notes.
2. From a clean checkout, run `npm ci --ignore-scripts`, `npm test` and
   `npm run build`, then zip the contents of `dist/` (not the folder) as
   `ToneStack-2-vX.Y.Z-browser-release.zip`.
3. Put the tag, archive name and SHA-256 in `.github/workflows/pages.yml`
   and merge the change.
4. Tag the merge commit, publish a GitHub release with that same ZIP and
   run the Pages workflow.
