#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (c) 2026 Oliver Gardiner
set -euo pipefail

# The Windows SDK contains .py and .bat entry points. Autotools needs commands
# Bash can call directly, so use small Python launchers in the build directory.
sdk_dir="${1:?Pass the activated Windows emsdk directory}"
shift
build_dir="${1:?Pass a fresh build directory}"
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
sdk_dir="$(cd "$sdk_dir" && pwd -P)"
mkdir -p "$build_dir/shims"
shim_dir="$(cd "$build_dir/shims" && pwd -P)"
export EM_CONFIG="$(cygpath -m "$sdk_dir/.emscripten")"
export TONESTACK_EMSCRIPTEN="$(cygpath -m "$sdk_dir/upstream/emscripten")"
export PATH="$shim_dir:$sdk_dir/upstream/bin:$sdk_dir/node/22.16.0_64bit/bin:$sdk_dir/python/3.13.3_64bit:$PATH"
for tool in emcc em++ emar emranlib; do
  printf '#!/usr/bin/env bash\nexec python.exe "$TONESTACK_EMSCRIPTEN/%s.py" "$@"\n' "$tool" > "$shim_dir/$tool"
  chmod +x "$shim_dir/$tool"
done
exec bash "$script_dir/build-engine.sh" "$build_dir"
