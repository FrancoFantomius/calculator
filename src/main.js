import './style.css'
import '@francofantomius/material-components/top-app-bar'
import '@francofantomius/material-components/navigation-bar'
import '@francofantomius/material-components/navigation-rail'
import '@francofantomius/material-components/icon-button'
import '@francofantomius/material-components/chip'
import '@francofantomius/material-components/dialog'
import '@francofantomius/material-components/snackbar'
import '@francofantomius/material-components/text-field'
import '@francofantomius/material-components/switch'
import { applyTheme, lightColorScheme, darkColorScheme } from '@francofantomius/material-components/theme'
import { evaluate, format, solveEquation, makeFunction } from './math.js'
import { setLanguage, getLanguage, t, LANGUAGES } from './i18n.js'
import { loadState, saveState, getHistory, addHistory, clearHistory } from './state.js'

const settings = loadState()
const state = {
  view: 'calc', expr: '', result: '', angle: settings.angle ?? 'deg',
  theme: settings.theme ?? 'system',
  lang: settings.language ?? navigator.language?.split('-')[0] ?? 'en',
  maxHistory: settings.maxHistory ?? 100,
  graphExpr: settings.graphExpr ?? 'x^2', graphFrom: -10, graphTo: 10,
}
if (!LANGUAGES.some(l => l.code === state.lang)) state.lang = 'en'
setLanguage(state.lang)

function isDark() {
  return state.theme === 'dark' ||
    (state.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
}
function applyThemeMode() {
  const dark = isDark()
  applyTheme(dark ? darkColorScheme : lightColorScheme)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  const icon = document.getElementById('themeIcon')
  if (icon) icon.textContent = dark ? 'light_mode' : 'dark_mode'
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyThemeMode)

// ---------- shell ----------
const app = document.getElementById('app')
app.innerHTML = `
<md-top-app-bar variant="small" title="${t('appName')}" fixed>
  <div slot="leading"><span class="material-symbols-outlined">calculate</span></div>
  <div slot="trailing">
    <button class="icon-btn" id="themeBtn" aria-label="${t('theme')}">
      <span class="material-symbols-outlined" id="themeIcon">dark_mode</span>
    </button>

  </div>
</md-top-app-bar>
<div class="shell">
  <md-navigation-rail class="rail" id="rail" aria-label="primary">
    ${[['calc', 'calculate', 'calculator'], ['history', 'history', 'history'], ['solver', 'functions', 'solver'], ['graph', 'show_chart', 'graph'], ['settings', 'settings', 'settings']]
      .map(([v, icon, key]) => `<md-navigation-rail-item value="${v}" icon="${icon}" label="${t(key)}"></md-navigation-rail-item>`).join('')}
  </md-navigation-rail>
  <main id="main"></main>
</div>
<md-navigation-bar class="bar" id="bar">
  ${[['calc', 'calculate', 'calculator'], ['history', 'history', 'history'], ['solver', 'functions', 'solver'], ['graph', 'show_chart', 'graph'], ['settings', 'settings', 'settings']]
    .map(([v, icon, key]) => `<md-navigation-bar-item value="${v}" icon="${icon}" label="${t(key)}"></md-navigation-bar-item>`).join('')}
</md-navigation-bar>
<md-snackbar id="snackbar"></md-snackbar>
<md-dialog id="confirmDialog" title="">
  <p id="dialogText"></p>
  <div slot="actions">
    <md-button id="dialogCancel">Cancel</md-button>
    <md-button id="dialogOk" variant="filled">OK</md-button>
  </div>
</md-dialog>
`
import('@francofantomius/material-components/button').catch(() => {})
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

function setView(v) {
  state.view = v
  document.querySelectorAll('md-navigation-rail-item, md-navigation-bar-item').forEach(el => {
    el.active = el.selected = el.getAttribute('value') === v
  })
  render()
}
document.querySelectorAll('md-navigation-rail-item, md-navigation-bar-item').forEach(el =>
  el.addEventListener('click', () => setView(el.getAttribute('value'))))
document.getElementById('themeBtn').addEventListener('click', () => {
  // Toggle the *effective* theme, not the setting: system+dark -> light, etc.
  state.theme = isDark() ? 'light' : 'dark'
  saveState({ theme: state.theme }); applyThemeMode()
})

// ---------- calculator ----------
// 4-column keypad, 6 rows:
//   %    CE   C    ⌫
//   1/x  x²   √x   :
//   7    8    9    ×
//   4    5    6    −
//   1    2    3    +
//   ±    0    .    =
const ROWS = [
  [['%', '%'], ['CE', 'ce'], ['C', 'clear'], ['backspace', 'back']],
  [['1/x', 'recip'], ['x²', 'square'], ['√x', 'sqrt'], [':', 'div']],
  [['7', '7'], ['8', '8'], ['9', '9'], ['×', 'mult']],
  [['4', '4'], ['5', '5'], ['6', '6'], ['−', 'minus']],
  [['1', '1'], ['2', '2'], ['3', '3'], ['+', 'plus']],
  [['+/-', 'neg'], ['0', '0'], ['.', '.'], ['=', 'equals']],
]

function keyButton([label, key]) {
  const content = label === 'backspace'
    ? '<span class="material-symbols-outlined">backspace</span>' : label
  return `<button class="key ${key === 'equals' ? 'eq' : ''}" data-key="${key}">${content}</button>`
}
function keyRow(row) {
  return `<div class="key-row">${row.map(k => keyButton(k)).join('')}</div>`
}

// Locate the last primary (trailing number or parenthesized group) in expr.
// Returns { start, end, text, paren } or null if there is none.
function trailingPrimary(expr) {
  if (!expr) return null
  const last = expr.at(-1)
  if (/[0-9.]/.test(last)) {
    let i = expr.length - 1; while (i >= 0 && /[0-9.]/.test(expr[i])) i--
    return { start: i + 1, end: expr.length, text: expr.slice(i + 1), paren: false }
  }
  if (last === ')') {
    let depth = 0
    for (let i = expr.length - 1; i >= 0; i--) {
      if (expr[i] === ')') depth++; else if (expr[i] === '(') depth--
      if (depth === 0) return { start: i, end: expr.length, text: expr.slice(i), paren: true }
    }
  }
  return null
}
// Replace the trailing primary with fn(primaryText, isParen).
function replaceTrailing(fn) {
  const p = trailingPrimary(state.expr)
  if (!p) return false
  state.expr = state.expr.slice(0, p.start) + fn(p.text, p.paren) + state.expr.slice(p.end)
  return true
}

function press(key) {
  if (key === 'clear') { state.expr = ''; state.result = '' }
  else if (key === 'ce') { // clear entry: drop only the trailing primary
    const p = trailingPrimary(state.expr)
    state.expr = p ? state.expr.slice(0, p.start) : state.expr.slice(0, -1)
    state.result = ''
  }
  else if (key === 'back') state.expr = state.expr.slice(0, -1)
  else if (key === 'equals') {
    try {
      const v = evaluate(state.expr, { angle: state.angle })
      state.result = format(v); addHistory(state.expr, state.result, state.maxHistory)
    } catch { state.result = t('invalid') }
  }
  else if (key === 'div' || key === '/') state.expr += '/'
  else if (key === 'mult' || key === '*') state.expr += '*'
  else if (key === 'minus' || key === '-') state.expr += '-'
  else if (key === 'plus' || key === '+') state.expr += '+'
  else if (key === '^') { if (trailingPrimary(state.expr)) state.expr += '^' }
  else if (key === '%') { // postfix percent: trailing number -> number/100
    if (trailingPrimary(state.expr)) state.expr += '/100'
  }
  else if (key === 'recip') replaceTrailing((p, paren) => paren ? `(${p})^-1` : `${p}^-1`) // 1/x
  else if (key === 'square') replaceTrailing((p, paren) => paren ? `(${p})^2` : `${p}^2`) // x^2
  else if (key === 'sqrt') replaceTrailing((p) => `sqrt(${p})`) // √x
  else if (key === 'neg') { // +/-: toggle the sign of the trailing primary
    const p = trailingPrimary(state.expr)
    if (p) {
      const before = state.expr.slice(0, p.start)
      if (before.endsWith('-') && (before.length === 1 || '+-*/%^('.includes(before.at(-2))))
        state.expr = before.slice(0, -1) + p.text
      else if (before.endsWith('+')) state.expr = before.slice(0, -1) + '-' + p.text
      else state.expr = before + '-' + p.text
    }
  }
  else if (/^[0-9.]$/.test(key)) state.expr += key
  else return // unknown key: ignore
  renderCalc()
}

function renderCalc() {
  if (state.view !== 'calc') return
  const disp = document.getElementById('displayExpr'); if (!disp) return
  disp.textContent = state.expr || t('enterExpression')
  document.getElementById('displayResult').textContent = state.result
}

function calcView() {
  main.innerHTML = `
  <div class="calc">
    <div class="display">
      <div id="displayExpr">${state.expr || t('enterExpression')}</div>
      <div id="displayResult" class="result">${state.result}</div>
    </div>
    <div class="keypad">
      ${ROWS.map(keyRow).join('')}
    </div>
  </div>`
  main.querySelectorAll('.key').forEach(b => b.addEventListener('click', () => press(b.dataset.key)))
  renderCalc()
}

// ---------- history ----------
function historyView() {
  const h = getHistory()
  main.innerHTML = `
  <div class="page">
    <h2>${t('history')}</h2>
    <md-button id="clearHistory" variant="tonal">${t('clearHistory')}</md-button>
    ${h.length ? `<ul class="history-list">${h.map((e, i) => `
      <li><button class="history-item" data-i="${i}"><span class="h-expr">${e.expr}</span><span class="h-res">= ${e.result}</span></button></li>`).join('')}</ul>`
      : `<p class="empty">${t('historyEmpty')}</p>`}
  </div>`
  document.getElementById('clearHistory').addEventListener('click', () => confirmDialog(t('clearHistory'), () => { clearHistory(); notify(t('historyCleared')); render() }))
  main.querySelectorAll('.history-item').forEach(b => b.addEventListener('click', () => {
    const e = h[+b.dataset.i]; state.expr = e.expr; setView('calc'); press('equals')
  }))
}

// ---------- solver ----------
function solverView() {
  main.innerHTML = `
  <div class="page">
    <h2>${t('solver')}</h2>
    <md-text-field label="${t('equation')}" placeholder="${t('equationPlaceholder')}" value="x^2 - 4 = 0" id="eqInput"></md-text-field>
    <md-button id="solveBtn" variant="filled">${t('solve')}</md-button>
    <div id="solveOut"></div>
  </div>`
  document.getElementById('solveBtn').addEventListener('click', () => {
    const eq = document.getElementById('eqInput').value.trim()
    const out = document.getElementById('solveOut')
    if (!eq.includes('=') || !/x/.test(eq)) { out.textContent = t('enterEquation'); return }
    try {
      const roots = solveEquation(eq, { angle: state.angle, range: [-100, 100] })
      out.innerHTML = roots.length
        ? `<h3>${t('solutions')}</h3><ul>${roots.map(r => `<li>x = ${format(r)}</li>`).join('')}</ul>
           <md-button id="plotBtn" variant="tonal">${t('plot')}</md-button>`
        : `<p class="empty">${t('noSolutions')}</p>`
      const plotBtn = document.getElementById('plotBtn')
      if (plotBtn) plotBtn.addEventListener('click', () => { state.graphExpr = eq.split('=')[0]; saveState({ graphExpr: state.graphExpr }); setView('graph') })
    } catch { out.textContent = t('invalid') }
  })
}

// ---------- graph ----------
function drawGraph() {
  const canvas = document.getElementById('graphCanvas'); if (!canvas) return
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w * dpr; canvas.height = h * dpr
  const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr)
  const expr = document.getElementById('gExpr').value || state.graphExpr
  const from = parseFloat(document.getElementById('gFrom').value) || -10
  const to = parseFloat(document.getElementById('gTo').value) || 10
  const style = getComputedStyle(document.documentElement)
  ctx.clearRect(0, 0, w, h)
  ctx.strokeStyle = style.getPropertyValue('--md-sys-color-outline') || '#888'; ctx.lineWidth = 1
  const px = (x) => (x - from) / (to - from) * w
  const py = (y) => h / 2 - y * (h / 20) // scale: 10 units vertical
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), h); ctx.stroke()
  let f; try { f = makeFunction(expr, state.angle) } catch { return }
  ctx.strokeStyle = style.getPropertyValue('--md-sys-color-primary') || '#6750a4'; ctx.lineWidth = 2
  ctx.beginPath(); let started = false
  for (let i = 0; i <= 800; i++) {
    const x = from + (to - from) * i / 800; let y
    try { y = f(x) } catch { y = NaN }
    if (!Number.isFinite(y) || Math.abs(y) > 20) { started = false; continue }
    if (!started) { ctx.moveTo(px(x), py(y)); started = true } else ctx.lineTo(px(x), py(y))
  }
  ctx.stroke()
  try {
    const roots = solveEquation(`${expr} = 0`, { angle: state.angle, range: [from, to], samples: 1000 })
    const out = document.getElementById('rootOut')
    out.textContent = roots.length ? `${t('roots')}: ${roots.map(r => format(r)).join(', ')}` : t('noSolutions')
  } catch { document.getElementById('rootOut').textContent = '' }
}
function graphView() {
  main.innerHTML = `
  <div class="page">
    <h2>${t('graph')}</h2>
    <md-text-field label="${t('function')}" placeholder="${t('functionPlaceholder')}" value="${state.graphExpr}" id="gExpr"></md-text-field>
    <div class="row">
      <md-text-field label="${t('from')}" type="number" value="-10" id="gFrom"></md-text-field>
      <md-text-field label="${t('to')}" type="number" value="10" id="gTo"></md-text-field>
      <md-button id="plotBtn" variant="filled">${t('plot')}</md-button>
    </div>
    <canvas id="graphCanvas" class="graph-canvas"></canvas>
    <p id="rootOut"></p>
  </div>`
  document.getElementById('plotBtn').addEventListener('click', () => { state.graphExpr = document.getElementById('gExpr').value; saveState({ graphExpr: state.graphExpr }); drawGraph() })
  drawGraph()
}

// ---------- settings ----------
function settingsView() {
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
  document.getElementById('langSel').addEventListener('change', e => { state.lang = e.target.value; setLanguage(state.lang); saveState({ language: state.lang }); render() })
  document.getElementById('themeSel').addEventListener('change', e => { state.theme = e.target.value; saveState({ theme: state.theme }); applyThemeMode() })
  document.getElementById('angleSel').addEventListener('change', e => { state.angle = e.target.value; saveState({ angle: state.angle }) })
  document.getElementById('maxHist').addEventListener('change', e => { state.maxHistory = +e.target.value || 100; saveState({ maxHistory: state.maxHistory }) })
  document.getElementById('clearAllBtn').addEventListener('click', () => confirmDialog(t('clearAll'), () => { localStorage.clear(); notify(t('dataCleared')); location.reload() }))
}

function render() {
  ({ calc: calcView, history: historyView, solver: solverView, graph: graphView, settings: settingsView })[state.view]()
  const bar = document.querySelector('md-top-app-bar'); if (bar) bar.title = t(state.view === 'calc' ? 'calculator' : state.view)
}

addEventListener('keydown', (e) => {
  if (state.view !== 'calc' || e.target.matches('input, select, textarea')) return
  if (/[0-9.]/.test(e.key)) press(e.key)
  else if ('+-*/%^'.includes(e.key)) press(e.key)
  else if (e.key === 'Delete') press('ce')
  else if (e.key === 'Enter') press('equals')
  else if (e.key === 'Backspace') press('back')
  else if (e.key === 'Escape') press('clear')
})
import { registerSW } from 'virtual:pwa-register'
registerSW({ immediate: true })
applyThemeMode(); setView('calc')
