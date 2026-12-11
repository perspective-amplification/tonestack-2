# Contributing to ToneStack 2

## Report a bug

Choose **Bug report** from the [issue chooser](https://github.com/perspective-amplification/tonestack-2/issues/new/choose). Describe what happened, what you expected, and how to reproduce it. Include your browser and operating system, the selected circuit, and any settings or sweep positions that matter. An exported configuration or screenshot can help.

## Suggest a circuit

Choose **New circuit suggestion** from the [issue chooser](https://github.com/perspective-amplification/tonestack-2/issues/new/choose). Name the circuit and its variant, and link to a public schematic, service manual, or SPICE deck if available. Include any known component values, control tapers, and source or load assumptions. A reference response with its settings helps validate the circuit.

## Before opening a pull request

Create a branch for your changes and open a pull request targeting `main`. All changes to `main` must go through a pull request, and the GitHub Actions **Build and test** check must pass before merging. GitHub automatically deletes the pull request's branch after merging.

Follow the [model-free simulator build guide](docs/design/model-free-engine.md) to compile the pinned engine into `build-engine/`. From the repository root, run:

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the [local preview](http://127.0.0.1:4173/tonestack-2/) and exercise the workflow you changed. In the pull request, describe the change and list the checks you ran. For a circuit change, include the settings and reference response you used to verify it.
