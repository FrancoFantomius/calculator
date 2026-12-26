# Calculator

A modern, offline-capable **Material Design 3** calculator PWA — standard and
scientific modes, equation solving, function graphing, history and
seven-language localization, built with [Vite](https://vite.dev/) and
[@francofantomius/material-components](https://www.npmjs.com/package/@francofantomius/material-components).

> This project was rewritten from the ground up from an earlier vanilla
> HTML/CSS/JS implementation. The icon set and the set of supported languages
> were carried over; everything else (UI, math engine, PWA plumbing) is new.

## Features

### Calculator
- **Standard / scientific** — switch with the segmented control.
- **Trigonometry** in both **degrees** and **radians** (toggle chip); inverse
  and hyperbolic functions included.
- **Powers, roots, log/ln**, constants `π` and `e`, `%`.
- **Memory** — `MC` / `MR` / `M+`, persisted across sessions.
- **Physical keyboard** support (`0–9`, `+ - * / %`, `Enter`, `Backspace`, `Esc`).
- Expression display with a live result preview.

### Equation solver
- Enter an equation containing `x` and `=` (e.g. `x^2 - 4 = 0`) and it is
  solved numerically (sign-change scan + bisection, range ±100).
- Results can be sent straight to the **graph** view.

### Graph
- Canvas plot of `f(x)` with configurable domain (`From` / `To`) and automatic
  root markers.
- Uses the same expression parser as the calculator.

### History
- Every successful calculation is stored in `localStorage` (configurable cap,
  default 100).
- Tap an entry to reload and re-evaluate it; clear the whole history from the
  History view.

### PWA & offline
- `vite-plugin-pwa` generates the service worker and a localized manifest
  (names/descriptions in all 7 languages, maskable icons).
- The app shell is precached, so the calculator works fully offline once
  installed.

### Localization
All UI strings — including the app name, navigation labels, settings and error
messages — are translated into:

| Code | Language |
|------|----------|
| `en` | English |
| `it` | Italiano |
| `es` | Español |
| `fr` | Français |
| `de` | Deutsch |
| `ru` | Русский |
| `zh` | 中文 |

Translations live in `src/i18n/*.json`; the runtime registry is `src/i18n.js`.
Language can be changed in **Settings** (persisted).

### Responsive layouts
- **Mobile** — bottom navigation bar (`md-navigation-bar`), compact 4-column
  keypad.
- **Desktop** (≥ 900 px) — side navigation rail (`md-navigation-rail`) and a
  wider 5-column keypad.

### Theme
Light / dark / system, applied through the M3 `applyTheme` color schemes
(`lightColorScheme` / `darkColorScheme`). The top-bar button toggles the
*effective* theme (so “system + dark OS” → light on first click).

## Technology

| Area | Choice |
|------|--------|
| Build / dev server | Vite 8 |
| UI components | `@francofantomius/material-components` (Lit-based M3 web components, granular subpath imports) |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`, `autoUpdate`) |
| Fonts | Roboto + Material Symbols Outlined (Google Fonts) |
| State | `localStorage` (`src/state.js`) |
| Math | Custom shunting-yard parser (`src/math.js`) — no `eval` |

## Getting started

```bash
npm install
npm run dev        # Vite dev server, http://localhost:5173
npm run build      # production build → dist/ (includes sw.js + manifest.webmanifest)
npm run preview    # serve the production build locally
```

## Project layout

```
index.html            entry point (fonts, PWA icon, <div id="app">)
vite.config.js        Vite + PWA manifest (icons, localized names/descriptions)
src/
  main.js             app shell, views: calculator / history / solver / graph / settings
  style.css           M3-token styling, responsive layouts, dark-mode fallbacks
  math.js             expression parser, evaluator, numeric solver, formatter
  state.js            localStorage: settings, history, memory
  i18n.js             language registry (LANGUAGES, setLanguage / getLanguage / t)
  i18n/*.json         translations: en, it, es, fr, de, ru, zh
public/               PWA icons (logo-192.png, logo-512.png)
img/                  legacy icon set (referenced by the PWA manifest)
```

## Expression syntax

```
2 + 3 * 4        basic arithmetic, precedence respected
x^2 - 4          powers (right-associative), variable x
sin(90)          trig (degrees or radians, depending on the angle mode)
sqrt(16)         sqrt, log (base 10), ln, abs
pi / e           constants
```

## License

MIT — see [LICENSE](LICENSE).
