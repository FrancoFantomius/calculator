# Calculator

**Version: 2.0.0**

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

Translations live in `translations/*.json`; the runtime registry is `src/i18n.js`.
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
| Fonts | Roboto 400/500/700 from Fontsource (`src/fonts.js`, bundled and precached for offline use); icons are local Material Symbols SVGs (`img/M3-icons/`, no Google Fonts) |
| State | `localStorage` (`src/state.js`) |
| Math | Custom shunting-yard parser (`src/math.js`) — no `eval` |

## Getting started

```bash
npm install
npm run dev        # Vite dev server, http://localhost:5173
npm run build      # production build → dist/ (includes sw.js + manifest.webmanifest)
npm run preview    # serve the production build locally
```

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub
Pages on every push to `main` (and on `v*` tags / manual dispatch).
No `base` changes are needed: the app is served from the domain root.

One-time setup:

1. Repository **Settings → Pages** → Source: **GitHub Actions**.
2. Point a DNS `CNAME` record for the subdomain (e.g.
   `calculator.francofantomius.com`) at `francofantomius.github.io`.
   The workflow writes that domain as `dist/CNAME` on every deploy
   (override it with the `PAGES_CUSTOM_DOMAIN` repository variable).
3. Merge to `main` (or run the workflow manually) — the site is live
   at the custom domain.

## Project layout

```
index.html            entry point (PWA icon, app shell markup)
equations.html        equation solver / graph entry point
settings.html         settings entry point
vite.config.js        Vite + PWA manifest (icons, localized names/descriptions, shortcuts)
src/
  main.js             calculator entry point, history sheet
  equations-main.js   equations entry point
  settings-main.js    settings entry point
  style.css           M3-token styling, responsive layouts, dark-mode fallbacks
  math.js             expression parser, evaluator, numeric solver, formatter
  state.js            localStorage: settings, history, memory
  i18n.js             language registry (LANGUAGES, setLanguage / getLanguage / t)
  icons.js            local M3 SVG icons (replaces the Google Fonts icon font)
  calculator/         calculator view
  equations/          equation solver and graph view
translations/         en, it, es, fr, de, ru, zh (checked with scripts/check-translations.js)
img/                  PWA app icons, M3 icon SVGs (img/M3-icons/) and generated
                      shortcut PNGs (img/shortcuts/)
scripts/              icon download / shortcut-icon generation / translation check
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
