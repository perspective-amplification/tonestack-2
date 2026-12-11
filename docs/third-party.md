# Third-party dependencies and redistribution

ToneStack 2 uses a model-free rebuild of EEcircuit's simulator wrapper.
The published npm binary and its bundled MOSFET model cards are not part
of the generated browser distribution. The catalogues use ordinary
ngspice components and ToneStack's own single-pole op-amp equivalent.

| Component | Pinned revision | Licence and notice |
| --- | --- | --- |
| EEcircuit engine wrapper and build helpers | Release 1.9.0 source, `424c21eb9f9bb91e72c1befe2d7fc2f09641316c` | MIT. The build retains the upstream licence in `vendor/eecircuit-engine.LICENSE.txt`. ToneStack omits upstream model imports and filesystem registrations, and loads a separate WebAssembly file. [Licence](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/LICENSE) |
| ngspice | 45.2, `724dc77b9153dc75eaec474b1f7a44f1fcf5f362` | Modified BSD and component-specific terms, including LGPL numparam. The full `COPYING` is at `vendor/ngspice.COPYING.txt`. The build disables XSPICE, OSDI, CIDER and the KLU solver, and removes the HICUM2 device. [COPYING](https://github.com/danchitnis/ngspice-sf-mirror/blob/724dc77b9153dc75eaec474b1f7a44f1fcf5f362/COPYING) |
| Emscripten runtime and linked system-library code | 4.0.23, SDK binary release `aaa43392544d695232b70eda706d751f18980c2a` | MIT or University of Illinois/NCSA for Emscripten, plus separate musl and compiler-rt notices. The files are `vendor/emscripten.LICENSE.txt`, `vendor/musl.COPYRIGHT.txt` and `vendor/compiler-rt.LICENSE.txt`. [Emscripten licence](https://github.com/emscripten-core/emscripten/blob/4.0.23/LICENSE) |

The corresponding-source download at `vendor/engine-source.tar.gz`
contains the exact ngspice source archive, wrapper source without model cards,
the build and patch scripts, and these notices. The build metadata records
the SDK and source pins. Keep this source download and the notice files
available alongside the object code. `vendor/spice.wasm` remains a separate
file so it can be replaced with a compatible rebuild.

See [the engine build](design/model-free-engine.md) for the source hashes
and toolchain. The previous preview used the published npm package, which
included unused third-party model cards with unverified terms for this use.
