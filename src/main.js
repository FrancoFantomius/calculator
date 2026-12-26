import './fonts.js' // local Roboto from Fontsource
import './icons.js' // local M3 icon SVGs instead of the Google Fonts icon font
import './style.css'
import './calculator.css'
import '@francofantomius/material-components/top-app-bar'
import '@francofantomius/material-components/navigation-bar'
import '@francofantomius/material-components/navigation-rail'
import '@francofantomius/material-components/icon-button'
import '@francofantomius/material-components/button'
import '@francofantomius/material-components/chip'
import '@francofantomius/material-components/dialog'
import '@francofantomius/material-components/snackbar'
import '@francofantomius/material-components/text-field'
import '@francofantomius/material-components/switch'
import '@francofantomius/material-components/bottom-sheet'
import '@francofantomius/material-components/list'
import { createState, initShell, t } from './shared.js'
import { renderCalculator, renderHistorySheet, press } from './calculator/view.js'
import { clearHistory } from './state.js'
import { registerSW } from 'virtual:pwa-register'

const state = createState()
const { main, notify, confirmDialog, setActive } = initShell(state, renderCalculator)

document.getElementById('historyBtn').addEventListener('click', () => {
  renderHistorySheet(state)
  document.getElementById('historySheet').open = true
})
document.getElementById('clearHistory').addEventListener('click', () => confirmDialog(t('clearHistory'), () => {
  clearHistory(); notify(t('historyCleared')); renderHistorySheet(state)
}))

addEventListener('keydown', (e) => {
  if (state.view !== 'calc' || e.target.matches('input, select, textarea')) return
  if (/[0-9.]/.test(e.key)) press(state, e.key)
  else if ('+-*/%^'.includes(e.key)) press(state, e.key)
  else if (e.key === 'Delete') press(state, 'back')
  else if (e.key === '(' || e.key === ')') press(state, 'paren')
  else if (e.key === 'Enter') press(state, 'equals')
  else if (e.key === 'Backspace') press(state, 'back')
  else if (e.key === 'Escape') press(state, 'clear')
})

registerSW({ immediate: true })
setActive('calc')
renderCalculator(main, state)
