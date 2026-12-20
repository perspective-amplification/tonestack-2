# ToneStack 2

[![CI status on main](https://github.com/perspective-amplification/tonestack-2/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/perspective-amplification/tonestack-2/actions/workflows/ci.yml)

ToneStack 2 is the browser-based successor to Perspective Amplification's Qt ToneStack application. Select any of the 20 passive circuits from the Qt catalogue or the Pearl OD5 active band filter. Edit components and tone controls to explore the simulated magnitude response. See the [roadmap](roadmap.md) for planned work.

## Quick Start

1. Open [ToneStack 2](https://perspective-amplification.github.io/tonestack-2/).
2. Choose **Fender tone stack** from the **Circuit** menu.
3. Under **Potentiometer sweep**, choose **Treble** for **Control**. Set **From** to **10**, **To** to **90**, and **Traces** to **5**.
4. Click **Run sweep** to plot the responses at positions 10, 30, 50, 70 and 90.

![Fender tone stack showing Bass, Mid and Treble controls and five frequency-response traces from a Treble potentiometer sweep](docs/images/fender-treble-sweep.png)

*Fender Treble sweep at positions 10, 30, 50, 70 and 90.*

## Features

- **21 circuits** with editable components and live frequency-response plots, including Fender and Pearl OD5.
- **Potentiometer sweeps** overlay the response at multiple control positions.
- **Named comparisons** let you save traces, recolour or delete them, and restore the settings that produced them.
- **Configuration import and export** supports ToneStack 2 JSON, with legacy Qt `.tsc` import for built-in circuits.
- **Shareable links** open a chosen circuit with any changed component values and pot settings. **Copy link** creates one from the current settings.

## Browser Support

v0.2.0 was verified on the public site in Chrome, Firefox and Playwright WebKit. v0.3.0 and v0.3.1 use the same simulator and were checked in Chromium. Native Safari on macOS and iOS was not tested. See the [browser release notes](docs/design/browser-release.md) for versions and test coverage.

## Downloads

- [v0.3.1 release notes](https://github.com/perspective-amplification/tonestack-2/releases/tag/v0.3.1)
- [Browser build ZIP](https://github.com/perspective-amplification/tonestack-2/releases/download/v0.3.1/ToneStack-2-v0.3.1-browser-release.zip)
- [ToneStack 2 application source archive](https://perspective-amplification.github.io/tonestack-2/tonestack-source.tar.gz)
- [Model-free simulator source archive](https://perspective-amplification.github.io/tonestack-2/vendor/engine-source.tar.gz)

## Build

First [build the pinned model-free simulator](docs/design/model-free-engine.md). Then run with Node.js 22 or later and npm:

```sh
npm ci
npm run build
npm run preview
```

Open <http://127.0.0.1:4173/tonestack-2/>. The plot recalculates as you edit. Sweep one potentiometer over a range of positions, or save the current trace as a named comparison. Comparisons can be recoloured, restored or deleted during the browser session. Use **Import configuration** for ToneStack 2 JSON or legacy Qt `.tsc` files. **Export configuration** downloads the selected circuit as ToneStack 2 JSON. Run `npm test` to check the catalogue and compare RC, Fender and Pearl OD5 sweeps with the Qt numerical references. The generated site is in `dist/`. See [build and validation](docs/design/build-and-validation.md) for the reference circuit and recorded browser results.

## Validation

The public build matched the Qt numerical baselines in Chrome, Firefox and Playwright WebKit. Each browser passed all 1,288 complex-voltage comparisons across eight sweeps, with 161 frequency points per sweep from 10 Hz to 100 kHz.

- **RC low-pass:** capacitor values of 1,000 pF and 2,200 pF.
- **Fender and Pearl OD5:** linear potentiometer positions 10, 49 and 90 for each circuit.

See the [detailed validation results](docs/design/build-and-validation.md) for per-case errors and tolerances.

## Known Limitations

- Legacy Qt `.tsc` import supports built-in circuits only.
- Potentiometer sweeps and named comparisons are session-only and disappear when you reload the page.

## Feedback

Open the [GitHub issue chooser](https://github.com/perspective-amplification/tonestack-2/issues/new/choose) and pick the **Bug report**, **Feature request**, or **New circuit suggestion** template.

See the [contribution guide](CONTRIBUTING.md) for build, test and pull request instructions.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE) and the [third-party licence register](docs/third-party.md).

## Companion projects

| Project | Relationship |
| --- | --- |
| [ToneStack](https://github.com/perspective-amplification/tonestack) | Qt desktop application and reference for circuit behaviour and saved configurations. |

See the [browser release candidate](docs/design/browser-release.md) for the verification matrix and publication status.
