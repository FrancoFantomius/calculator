import { applyTheme, lightColorScheme, darkColorScheme } from '@francofantomius/material-components/theme'
import { setLanguage, getLanguage, t, LANGUAGES } from './i18n.js'
import { loadState, saveState } from './state.js'

export { setLanguage, getLanguage, t, LANGUAGES, saveState }

export function createState() {
  const settings = loadState()
  const state = {
    view: 'calc', expr: '', result: '', angle: settings.angle ?? 'deg',
    theme: settings.theme ?? 'system',
    lang: settings.language ?? navigator.language?.split('-')[0] ?? 'en',
    maxHistory: settings.maxHistory ?? 100,
    equation: settings.equation ?? settings.graphExpr ?? 'x^2 - 4 = 0',
  }
  if (!LANGUAGES.some(l => l.code === state.lang)) state.lang = 'en'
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
  ['settings', 'settings', 'settings', null],
]

// Build the shell from the static markup in the HTML page: set the top-bar
// title, localised nav labels and active state, and wire theme/nav clicks.
// `renderPage` re-renders the current page's view in <main>; `renderSettings`
// replaces it with the shared settings view.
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
  function renderSettings() {
    main.innerHTML = `
  <div class="page">
    <h2>${t('settings')}</h2>
    <label class="field"><span>${t('language')}</span>
      <select id="langSel">${LANGUAGES.map(l => `<option value="${l.code}" ${l.code === state.lang ? 'selected' : ''}>${l.label}</option>`).join('')}</select>
    </label>
    <label class="field"><span>${t('theme')}</span>
      <select id="themeSel">
        <option value="system" ${state.theme === 'system' ? 'selected' : ''}>${t('system')}</option>
        <option value="light" ${state.theme === 'light' ? 'selected' : ''}>${t('light')}</option>
        <option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>${t('dark')}</option>
      </select>
    </label>
    <label class="field"><span>${t('angleMode')}</span>
      <select id="angleSel">
        <option value="deg" ${state.angle === 'deg' ? 'selected' : ''}>${t('degrees')}</option>
        <option value="rad" ${state.angle === 'rad' ? 'selected' : ''}>${t('radians')}</option>
      </select>
    </label>
    <label class="field"><span>${t('maxHistory')}</span>
      <input type="number" id="maxHist" value="${state.maxHistory}" min="1" max="500">
    </label>
    <md-button id="clearAllBtn" variant="outlined">${t('clearAll')}</md-button>
  </div>`
    document.getElementById('langSel').addEventListener('change', e => { state.lang = e.target.value; setLanguage(state.lang); saveState({ language: state.lang }); renderSettings() })
    document.getElementById('themeSel').addEventListener('change', e => { state.theme = e.target.value; saveState({ theme: state.theme }); applyThemeMode(state) })
    document.getElementById('angleSel').addEventListener('change', e => { state.angle = e.target.value; saveState({ angle: state.angle }) })
    document.getElementById('maxHist').addEventListener('change', e => { state.maxHistory = +e.target.value || 100; saveState({ maxHistory: state.maxHistory }) })
    document.getElementById('clearAllBtn').addEventListener('click', () => confirmDialog(t('clearAll'), () => { localStorage.clear(); notify(t('dataCleared')); location.reload() }))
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
      if (entry[0] === 'settings') { setActive('settings'); renderSettings() }
      else if (entry[3] && location.pathname !== entry[3]) location.assign(entry[3])
      else { setActive(entry[0]); renderPage() }
    }))

  applyThemeMode(state)
  return { main, notify, confirmDialog, setActive, renderSettings }
}
