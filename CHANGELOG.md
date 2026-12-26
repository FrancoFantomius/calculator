# Changelog

All notable changes to this project are documented here. This project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-27

First release of the Material Design 3 rewrite (branch `material-version`,
based on `main` at `1033ae5` "New icons").

### Added

- Standard and scientific calculator with trigonometry in degrees/radians,
  powers, roots, log/ln, constants `π` and `e`, `%`, and memory
  (`MC` / `MR` / `M+`, persisted across sessions).
- Physical keyboard support and a live result preview.
- Equation solver: numeric solution of equations in `x` (sign-change scan
  + bisection, range ±100), with results sendable to the graph view.
- Function graphing on a canvas, with configurable domain and automatic
  root markers.
- History view (configurable cap, default 100) with tap-to-reload and
  clear-all confirmation.
- Settings page: light / dark / system theme, language, history cap and
  reset.
- Seven-language localization (en, it, es, fr, de, ru, zh), including
  app name, navigation, settings and error messages.
- Responsive layouts: bottom navigation bar on mobile, side navigation
  rail and a wider keypad on desktop (≥ 900 px).
- PWA support with `vite-plugin-pwa` (Workbox `generateSW`, `autoUpdate`),
  a localized manifest (names/descriptions in all seven languages) and
  app-icon shortcuts (Calculator / Equations / Settings) with generated
  PNG icons (`scripts/generate-shortcut-icons.js`, `sharp`).
- Local Material Symbols SVG icon set (`img/M3-icons/`, downloaded by
  `scripts/download-m3-icons.js`) — no Google Fonts dependency for icons.

### Changed

- Ground-up rewrite of the UI, math engine and PWA plumbing in Material
  Design 3 with `@francofantomius/material-components` (Lit-based web
  components), Vite 8 and `vite-plugin-pwa`.
- Expression parser: shunting-yard implementation supporting the `y`
  variable and parentheses; no `eval`.
- Replaced the Google Fonts stylesheet with local Roboto 400/500/700
  from Fontsource (`@fontsource/roboto`, imported in `src/fonts.js`),
  so the app shell — including the font — is fully offline-capable.
- Service worker precaches all assets needed offline: app shell, bundled
  translations, all M3 icon SVGs, app icons and shortcut icons.

### Fixed

- Calculator layout overflow and responsiveness issues.
- Animation glitches in the calculator view.

## [Unreleased]

- Nothing yet.
