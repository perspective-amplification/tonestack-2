# Model-free simulator build

ToneStack 2 rebuilds the EEcircuit wrapper without its packaged model cards.
It uses ngspice 45.2 with a small Asyncify integration and a separate,
replaceable WebAssembly file. No npm simulator binary is used in this build.

## Pinned inputs

| Input | Revision or version |
| --- | --- |
| EEcircuit wrapper and upstream build helpers | `424c21eb9f9bb91e72c1befe2d7fc2f09641316c` |
| ngspice 45.2 source | `724dc77b9153dc75eaec474b1f7a44f1fcf5f362` |
| Emscripten SDK | 4.0.23, emsdk `c0bb220cb6e6f4e0fabb6f6db9efd53390ef5e56` |
| LLVM, Binaryen and Emscripten SDK release bundle | `aaa43392544d695232b70eda706d751f18980c2a` |
| Node.js used to prepare the wrapper | 22.16.0 |
| Windows build shell | MSYS2 base x86_64 20261120, SHA-256 `7da0decc9f5823a5d12a9b137de69fc9b0f4e492844bd04e7e94420285fa40a2` |
| Build utilities used on Windows | Autoconf 2.73, Automake 1.18.1, libtool 2.6.2, make 4.4.1, Bison 3.8.2, Flex 2.6.4 |

The build checks both source archive hashes before extracting either archive.
It removes the HICUM2 C++ device using EEcircuit's pinned helper, disables
XSPICE, OSDI, CIDER and KLU, and adds an asynchronous hook to the ngspice
command loop. The wrapper starts from the pinned upstream implementation
and omits its model imports and virtual filesystem registrations.

## Build and validation

Start in a shell with the pinned Emscripten SDK active and the build utilities
on PATH. On Windows use MSYS2 and the SDK's Python-backed shell shims; the
Windows SDK provides Python entry points in place of Unix launchers.

```sh
bash scripts/build-engine.sh build-engine
npm test
npm run build
npm run preview
```

On Windows, activate the pinned SDK with `emsdk.bat install 4.0.23` and
`emsdk.bat activate 4.0.23` from its pinned checkout. Then run
`bash scripts/build-engine-msys.sh /path/to/emsdk build-engine` in MSYS2 in
place of the first command above.

The engine build takes a fresh build directory. It produces the JavaScript
wrapper, Emscripten glue and `spice.wasm` under `build-engine/runtime/`.
It also collects the exact ngspice source archive, modified EEcircuit
wrapper, build scripts, input pins and notices into
`engine-source.tar.gz`. The application copies those files into
`dist/vendor/`. Serve `spice.wasm` with `application/wasm` and keep it
beside its loader. The source archive and licence links are available from
the application footer.

The verified `spice.wasm` SHA-256 is
`05cc79ae10c60b8fc2e1c9604e2108d4b9e7f1b40f6269dd5bcef52d8316fb1a`.
The application source is available as `dist/tonestack-source.tar.gz`.
