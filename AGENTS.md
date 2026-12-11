# Repository guidance

Follow the Perspective Amplification [software repository standard](https://github.com/perspective-amplification/standards/blob/main/software-repo-standard.md) and [web app style standard](https://github.com/perspective-amplification/standards/blob/main/webapp-style/webapp-style-standard.md). Use the shared `pa-tokens.css` variables and components for the interface.

- Do not edit vendored code in `dependencies/` or generated output for routine work.
- Do not flash, connect to or operate hardware unless asked.
- Check executable code before relying on documentation. Do not invent values, behaviour or test results. Say what remains unverified.
- Coordinate interface changes across repositories and update the versioned contract in the owning firmware repository where applicable.
- Keep `docs/design/` aligned with current behaviour and keep proposed work in `roadmap.md`.
- Use GPL-3.0-or-later for project source. Keep `LICENSE` unmodified, preserve copyright notices and put the SPDX identifier and Oliver Gardiner copyright line in each source file.
- Pin dependencies, check licence compatibility and record versions and licences in `docs/third-party.md`.
- Use British English. Report the build and validation commands actually run. Commit or push only when asked.
