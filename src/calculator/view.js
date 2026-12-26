import { evaluate, format, addParens } from '../math.js'
import { t } from '../i18n.js'
import { getHistory, addHistory, saveState } from '../state.js'

// 4-column keypad, 6 rows:
//   %    ()   C    ⌫
//   1/x  x²   √x   ÷
//   7    8    9    ×
//   4    5    6    −
//   1    2    3    +
//   ±    0    .    =
// Scientific mode prepends two rows (8 buttons) to the basic keypad:
//   sin   cos   sin⁻¹   cos⁻¹
//   xʸ    eˣ    π       e
const SCI_ROWS = [
  [['sin', 'sin'], ['cos', 'cos'], ['sin⁻¹', 'asin'], ['cos⁻¹', 'acos']],
  [['xʸ', 'power'], ['eˣ', 'exp'], ['π', 'pi'], ['e', 'e']],
]
const ROWS = [
  [['%', '%'], ['()', 'paren'], ['C', 'clear'], ['backspace', 'back']],
  [['1/x', 'recip'], ['x²', 'square'], ['√x', 'sqrt'], ['÷', 'div']],
  [['7', '7'], ['8', '8'], ['9', '9'], ['×', 'mult']],
  [['4', '4'], ['5', '5'], ['6', '6'], ['−', 'minus']],
  [['1', '1'], ['2', '2'], ['3', '3'], ['+', 'plus']],
  [['+/-', 'neg'], ['0', '0'], ['.', '.'], ['=', 'equals']],
]
const OPERATORS = new Set(['plus', 'minus', 'mult', 'div'])

function keyButton([label, key], scientific = false) {
  if (label === 'backspace')
    return `<md-button class="key" variant="outlined" icon="backspace" data-key="${key}" aria-label="backspace"></md-button>`
  const variant = scientific ? 'tonal' : key === 'equals' ? 'filled' : OPERATORS.has(key) ? 'tonal' : 'outlined'
  return `<md-button class="key" variant="${variant}" data-key="${key}">${label}</md-button>`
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
function replaceTrailing(expr, fn) {
  const p = trailingPrimary(expr)
  if (!p) return null
  return expr.slice(0, p.start) + fn(p.text, p.paren) + expr.slice(p.end)
}

export function press(state, key) {
  if (key === 'clear') { state.expr = ''; state.result = '' }
  else if (key === 'paren') state.expr = addParens(state.expr)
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
  else if (key === 'recip') { const r = replaceTrailing(state.expr, (p, paren) => paren ? `(${p})^-1` : `${p}^-1`); if (r !== null) state.expr = r } // 1/x
  else if (key === 'square') { const r = replaceTrailing(state.expr, (p, paren) => paren ? `(${p})^2` : `${p}^2`); if (r !== null) state.expr = r } // x^2
  else if (key === 'sqrt') { const r = replaceTrailing(state.expr, (p) => `sqrt(${p})`); if (r !== null) state.expr = r } // √x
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
  else if (key === 'power') { if (trailingPrimary(state.expr)) state.expr += '^' } // xʸ
  else if (key === 'exp') { // eˣ: wrap the trailing primary, else open exp(
    const r = replaceTrailing(state.expr, (p) => `exp(${p})`); if (r !== null) state.expr = r; else state.expr += 'exp('
  }
  else if (['sin', 'cos', 'asin', 'acos'].includes(key)) { // wrap trailing primary, else open fn(
    const r = replaceTrailing(state.expr, (p) => `${key}(${p})`); if (r !== null) state.expr = r; else state.expr += `${key}(`
  }
  else if (key === 'pi' || key === 'e') { // constants: implicit * after a number / closing paren
    state.expr += trailingPrimary(state.expr) ? `*${key}` : key
  }
  else if (/^[0-9.]$/.test(key)) state.expr += key
  else return // unknown key: ignore
  renderCalc(state)
}

// md-button's shadow button has a fixed 40px height that light-DOM
// CSS cannot override, so a host stretched to a circle would still
// show a 40px pill inside it. Force the inner button to fill the
// host (height: 100%); the host's own height — animated between the
// circular basic size and 56px in scientific mode — then drives the
// visible shape. Runs once per render: toggling the mode only flips
// classes, so the same forced buttons animate without re-rendering.
function forceKeyButton(b) {
  const apply = () => {
    const inner = b.shadowRoot?.querySelector('button, a')
    if (!inner) return false
    inner.style.height = '100%'
    inner.style.minHeight = '100%'
    inner.style.alignSelf = 'stretch'
    return true
  }
  if (apply()) return
  if (b.shadowRoot) {
    const observer = new MutationObserver(() => { if (apply()) observer.disconnect() })
    observer.observe(b.shadowRoot, { childList: true, subtree: true })
    b.updateComplete?.then(apply)
  } else {
    b.updateComplete?.then(() => forceKeyButton(b))
  }
}

function renderCalc(state) {
  const disp = document.getElementById('displayExpr'); if (!disp) return
  disp.textContent = state.expr || t('enterExpression')
  document.getElementById('displayResult').textContent = state.result
}

// Flip the keypad between basic and scientific mode. Toggling only
// flips classes, so the already-rendered sci rows animate in/out
// without a re-render (see .keypad.scientific in calculator.css).
function syncScientific(state, root) {
  const keypad = root.querySelector('.keypad')
  const on = !!state.scientific
  keypad.classList.toggle('scientific', on)
  keypad.classList.toggle('basic', !on)
  const toggle = document.getElementById('sciBtn')
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(on))
    toggle.setAttribute('aria-label', t('scientific'))
  }
}

// Fill the static keypad markup from index.html (or rebuild it if
// settings replaced <main>), wire the keys and sync the display.
export function renderCalculator(main, state) {
  let root = main.querySelector('.calc')
  if (!root) {
    main.innerHTML = `
  <div class="calc">
    <div class="display">
      <div id="displayExpr">${state.expr || t('enterExpression')}</div>
      <div id="displayResult" class="result">${state.result}</div>
    </div>
    <div class="keypad basic">
      <div class="sci-rows"><div class="sci-inner"></div></div>
      <div class="basic-keys"></div>
    </div>
  </div>`
    root = main.querySelector('.calc')
  }
  const sci = root.querySelector('.sci-inner')
  const basic = root.querySelector('.basic-keys')
  if (!sci.childElementCount) sci.innerHTML = SCI_ROWS.flat().map(([label, key]) => keyButton([label, key], true)).join('')
  if (!basic.childElementCount) basic.innerHTML = ROWS.flat().map(([label, key]) => keyButton([label, key])).join('')
  syncScientific(state, root)
  const toggle = document.getElementById('sciBtn')
  if (toggle && !toggle.dataset.wired) {
    toggle.dataset.wired = '1'
    toggle.addEventListener('click', () => {
      state.scientific = !state.scientific
      saveState({ scientific: state.scientific })
      syncScientific(state, root)
    })
  }
  root.querySelectorAll('.key').forEach(b => {
    if (!b.dataset.wired) { b.dataset.wired = '1'; b.addEventListener('click', () => press(state, b.dataset.key)) }
  })
  root.querySelectorAll('.key').forEach(forceKeyButton)
  renderCalc(state)
}

export function renderHistorySheet(state) {
  const body = document.getElementById('historySheetBody'); if (!body) return
  const h = getHistory()
  if (!h.length) { body.innerHTML = `<p class="empty">${t('historyEmpty')}</p>`; return }
  body.innerHTML = `<md-list>${h.map((e, i) => `
    <md-list-item interactive headline="${e.expr}" supporting-text="${e.result}" data-i="${i}"></md-list-item>`).join('')}</md-list>`
  body.querySelectorAll('md-list-item').forEach(item => item.addEventListener('click', () => {
    const e = h[+item.dataset.i]
    document.getElementById('historySheet').open = false
    state.expr = e.expr; state.result = e.result
    renderCalc(state)
  }))
}
