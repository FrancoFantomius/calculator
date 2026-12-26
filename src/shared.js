import { applyTheme, lightColorScheme, darkColorScheme } from '@francofantomius/material-components/theme'
import { setLanguage, getLanguage, t, LANGUAGES } from './i18n.js'
import { loadState, saveState } from './state.js'

export { setLanguage, getLanguage, t, LANGUAGES, saveState }

export function resolveBrowserLanguage() {
  const code = navigator.language?.split('-')[0]?.toLowerCase()
  return LANGUAGES.some(l => l.code === code) ? code : 'en'
}

export function createState() {
  const settings = loadState()
  const pref = settings.language ?? 'auto'
  const langPref = pref === 'auto' || LANGUAGES.some(l => l.code === pref) ? pref : 'en'
  const state = {
    view: 'calc', expr: '', result: '', scientific: settings.scientific ?? false, angle: settings.angle ?? 'deg',
    theme: settings.theme ?? 'system',
    langPref,
    lang: langPref === 'auto' ? resolveBrowserLanguage() : langPref,
    maxHistory: settings.maxHistory ?? 70,
    equation: settings.equation ?? settings.graphExpr ?? 'x^2 - 4 = 0',
  }
  setLanguage(state.lang)
  return state
}

export function isDark(state) {
  return state.theme === 'dark' ||
    (state.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
}

export function applyThemeMode(state) {
  const dark = isDark(state)
  applyTheme(dark ? darkColorScheme : lightColorScheme)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  const btn = document.getElementById('themeBtn')
  if (btn) { btn.icon = dark ? 'light_mode' : 'dark_mode'; btn.setAttribute('icon', btn.icon) }
}

const NAV = [
  ['calc', 'calculate', 'calculator', '/index.html'],
  ['equations', 'functions', 'equations', '/equations.html'],
  ['settings', 'settings', 'settings', '/settings.html'],
]

// Build the shell from the static markup in the HTML page: set the top-bar
// title, localised nav labels and active state, and wire theme/nav clicks.
// `renderPage` re-renders the current page's view in <main>.
export function initShell(state, renderPage) {
  const main = document.getElementById('main')
  const snackbar = document.getElementById('snackbar')
  const dialog = document.getElementById('confirmDialog')

  function notify(msg) { snackbar.textContent = msg; snackbar.open = true; setTimeout(() => snackbar.open = false, 2400) }
  function confirmDialog(msg, onOk) {
    dialog.title = t('settings'); document.getElementById('dialogText').textContent = msg; dialog.open = true
    const ok = document.getElementById('dialogOk'), cancel = document.getElementById('dialogCancel')
    const done = (fn) => { dialog.open = false; ok.onclick = cancel.onclick = null; fn?.() }
    ok.onclick = () => done(onOk); cancel.onclick = () => done()
  }
  function setActive(value) {
    state.view = value
    // The rail/bar parents own the highlight: they default to index 0
    // and re-sync their items on slotchange, overwriting any `active`
    // set directly on the items. Drive them via select() instead.
    const index = NAV.findIndex(([v]) => v === value)
    document.querySelectorAll('md-navigation-rail, md-nav-rail, md-navigation-bar, md-nav-bar').forEach(el => {
      if (index >= 0) el.activeIndex = index
    })
    const bar = document.querySelector('md-top-app-bar')
    if (bar) bar.title = t(value === 'calc' ? 'calculator' : value)
  }
  // Localise nav labels (icons and values are static in the HTML).
  document.querySelectorAll('md-navigation-rail-item, md-navigation-bar-item').forEach(el => {
    const entry = NAV.find(([v]) => v === el.getAttribute('value'))
    if (entry) el.setAttribute('label', t(entry[2]))
  })
  document.getElementById('themeBtn')?.addEventListener('click', () => {
    state.theme = isDark(state) ? 'light' : 'dark'
    saveState({ theme: state.theme }); applyThemeMode(state)
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyThemeMode(state))
  document.querySelectorAll('md-navigation-rail-item, md-navigation-bar-item').forEach(el =>
    el.addEventListener('click', () => {
      const entry = NAV.find(([v]) => v === el.getAttribute('value'))
      if (!entry) return
      if (entry[3] && location.pathname !== entry[3]) location.assign(entry[3])
      else { setActive(entry[0]); renderPage() }
    }))

  applyThemeMode(state)
  return { main, notify, confirmDialog, setActive }
}
