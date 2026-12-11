# Browser release candidate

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

## Browser verification

The production build was served under `/tonestack-2/` on Windows. The
same automated workflow ran in installed Chrome and the Firefox and WebKit
builds from Playwright 1.66.0.

| Browser | Version | Workflow result |
| --- | --- | --- |
| Chrome (Chromium) | 158.0.8127.108 | Passed |
| Playwright Firefox | 162.0 | Passed |
| Playwright WebKit | 27.2 | Passed |
| Safari on an Apple device | Unverified | WebKit on Windows does not cover Safari-specific browser or OS behaviour. |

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

## Publication status

GitHub Pages is not enabled on the configured repository. The verified release archive is ready for static hosting. Safari on an
Apple device remains outside the verified browser matrix.
