# ToneStack 2 roadmap

## Completed

- Browser release v0.3.2 keeps each pot segment at least 1 Ω, so the end stops (positions 0 and 99) no longer pass a zero-ohm resistor to ngspice.
- Browser release v0.3.1 stops reporting common tracking parameters, such as `utm_source` and `fbclid`, as ignored link settings.
- Browser release v0.3.0 lists the basic filters after the tone stacks and adds shareable circuit links. It uses the v0.2.0 simulator unchanged and was checked in Chromium.
- Browser release v0.2.0 added the shared branding and schematic notation. Chrome, Firefox and Playwright WebKit passed the public-site checks. See the [browser release notes](docs/design/browser-release.md).
