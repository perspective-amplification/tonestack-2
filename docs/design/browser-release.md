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

## GitHub Pages

[The public site](https://perspective-amplification.github.io/tonestack-2/)
serves the verified [v0.1.0 release ZIP](https://github.com/perspective-amplification/tonestack-2/releases/tag/v0.1.0).
The manually dispatched Pages workflow checks the release ZIP's SHA-256
and verifies both source archives and licence notices are present before
deploying. To publish a later version, update the release tag and SHA-256
in `.github/workflows/pages.yml` to match the verified release asset.

All 21 files served by Pages matched the release ZIP byte for byte. The
public WebAssembly file was served as `application/wasm`. Chrome,
Firefox and Playwright WebKit each passed the public workflow and all
1,288 Qt baseline samples. Safari on an Apple device remains outside
the verified browser matrix.
