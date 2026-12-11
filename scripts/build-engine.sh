#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (c) 2026 Oliver Gardiner
set -euo pipefail

ngspice_rev=724dc77b9153dc75eaec474b1f7a44f1fcf5f362
ngspice_hash=3d3bfc7b3480feb55a7a16a9c211a0aaecd8155b6e231a523fbd749c4e39fe1d
ee_rev=424c21eb9f9bb91e72c1befe2d7fc2f09641316c
sdk_rev=c0bb220cb6e6f4e0fabb6f6db9efd53390ef5e56
sdk_version=4.0.23

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
work_dir="${1:?Pass a fresh build directory}"
mkdir -p -- "$work_dir"
cd -- "$work_dir"
work_dir="$PWD"

emcc --version | sed -n '1p' | grep -F " $sdk_version " >/dev/null
if [[ "$(node --version)" != v22.16.0 ]]; then
  echo 'Use Node.js 22.16.0 from the pinned SDK to prepare the simulator wrapper.' >&2
  exit 1
fi
export SOURCE_DATE_EPOCH=1767225600
export TZ=UTC
export LC_ALL=C

fetch() {
  local url="$1" file="$2" expected="$3"
  if [[ ! -f "$file" ]]; then
    curl -fsSL --retry 3 "$url" -o "$file.part"
    mv -- "$file.part" "$file"
  fi
  printf '%s  %s\n' "$expected" "$file" | sha256sum --check -
}
fetch "https://codeload.github.com/danchitnis/ngspice-sf-mirror/tar.gz/$ngspice_rev" ngspice.tgz "$ngspice_hash"
fetch "https://codeload.github.com/eelab-dev/EEcircuit-engine/tar.gz/$ee_rev" engine-source.tgz e847152a73df19d7a3ece07cd60c63ec7e47e038d2dd615d5dd5cce0515e8d6b
mkdir ngspice eecircuit
tar -xzf ngspice.tgz -C ngspice --strip-components=1
tar -xzf engine-source.tgz -C eecircuit --strip-components=1

cd ngspice
bash "$work_dir/eecircuit/Docker/hicum2_patch.sh"
sed -i 's/-Wno-unused-but-set-variable/-Wno-unused-const-variable/g; s/AC_CHECK_FUNCS(\[time getrusage\])/AC_CHECK_FUNCS([time])/g' configure.ac
node "$script_dir/engine-source.mjs" patch src/frontend/control.c
sed -i '/^AX_PROG_CC_FOR_BUILD$/d' configure.ac
./autogen.sh
mkdir wasm-build
cd wasm-build

CC=emcc CXX=em++ AR=emar RANLIB=emranlib LD=wasm-ld NM=llvm-nm STRIP=llvm-strip CFLAGS=-O2 bash ../configure --host=wasm32-unknown-emscripten --disable-debug --disable-openmp --disable-xspice \
  --disable-osdi --disable-cider --disable-klu --without-x --without-readline \
  --without-editline --without-fftw3
sed -i 's|$(ngspice_LDADD) $(LIBS)|$(ngspice_LDADD) $(LIBS) -O2 -sASYNCIFY=1 -sENVIRONMENT=web,worker -sALLOW_MEMORY_GROWTH=1 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORTED_RUNTIME_METHODS=FS,Asyncify,callMain --pre-js ../../../eecircuit/Docker/pre.js -o spice.mjs|' src/Makefile
grep -q -- '-sASYNCIFY=1' src/Makefile
make -j"${ENGINE_JOBS:-4}"

cd "$work_dir"
emscripten_dir="${TONESTACK_EMSCRIPTEN:-$(dirname "$(command -v emcc)")}"
node "$script_dir/package-engine.mjs" "$work_dir" "$emscripten_dir"
cat > runtime/engine-build.txt <<EOF
ngspice source: $ngspice_rev
ngspice archive SHA-256: $ngspice_hash
EEcircuit source: $ee_rev
EEcircuit source archive SHA-256: e847152a73df19d7a3ece07cd60c63ec7e47e038d2dd615d5dd5cce0515e8d6b
emsdk source: $sdk_rev
Emscripten: $sdk_version
SDK release bundle: aaa43392544d695232b70eda706d751f18980c2a
Node: $(node --version)

The source archive contains the pinned ngspice input, the wrapper used in
this build, the build scripts, and licence notices. The matching SDK source
is available at https://github.com/emscripten-core/emscripten/tree/4.0.23.
EOF
printf '\nRuntime file SHA-256 hashes:\n' >> runtime/engine-build.txt
(cd runtime && sha256sum eecircuit-engine.mjs readOutput.mjs spice.mjs spice.wasm) >> runtime/engine-build.txt
cp runtime/engine-build.txt corresponding-source/
tar --sort=name --mtime="@$SOURCE_DATE_EPOCH" --owner=0 --group=0 --numeric-owner \
  -cf - -C corresponding-source . | gzip -n > runtime/engine-source.tar.gz
