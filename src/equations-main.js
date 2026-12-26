import './fonts.js' // local Roboto from Fontsource
import './icons.js' // local M3 icon SVGs instead of the Google Fonts icon font
import './style.css'
import './equations.css'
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
import { createState, initShell } from './shared.js'
import { renderEquations } from './equations/view.js'
import { registerSW } from 'virtual:pwa-register'

const state = createState()
const { main, setActive } = initShell(state, () => renderEquations(main, state))

registerSW({ immediate: true })
setActive('equations')
renderEquations(main, state)
