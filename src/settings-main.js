import './fonts.js' // local Roboto from Fontsource
import './icons.js' // local M3 icon SVGs instead of the Google Fonts icon font
import './style.css'
import './settings.css'
import '@francofantomius/material-components/navigation-bar'
import '@francofantomius/material-components/navigation-rail'
import '@francofantomius/material-components/icon-button'
import '@francofantomius/material-components/button'
import '@francofantomius/material-components/segmented-button'
import '@francofantomius/material-components/menu'
import '@francofantomius/material-components/slider'
import '@francofantomius/material-components/dialog'
import '@francofantomius/material-components/snackbar'
import { createState, initShell, t, LANGUAGES, applyThemeMode, resolveBrowserLanguage } from './shared.js'
import { saveState, clearHistory } from './state.js'
import { setLanguage } from './i18n.js'
import { registerSW } from 'virtual:pwa-register'

const DEFAULTS = { theme: 'system', angle: 'deg', maxHistory: 70, scientific: false }

const state = createState()
const { main, notify, confirmDialog, setActive } = initShell(state, () => renderSettings())

function segmentedSet(id, options, current) {
  return `<md-segmented-button-set id="${id}">` + options.map(([value, label, icon]) =>
    `<md-segmented-button value="${value}" label="${label}" ${icon ? `icon="${icon}"` : ''} ${value === current ? 'selected' : ''}></md-segmented-button>`
  ).join('') + `</md-segmented-button-set>`
}

function wireSegmented(id, onSelect) {
  const set = document.getElementById(id)
  set.querySelectorAll('md-segmented-button').forEach(btn => {
    btn.addEventListener('click', () => {
      set.querySelectorAll('md-segmented-button').forEach(b => b.removeAttribute('selected'))
      btn.setAttribute('selected', '')
      onSelect(btn.getAttribute('value'))
    })
  })
}

function renderSettings() {
  const maxHistory = Math.min(100, Math.max(1, state.maxHistory ?? DEFAULTS.maxHistory))
  main.innerHTML = `
  <div class="settings-page">
    <h1 class="settings-title">${t('settings')}</h1>
    <div class="setting">
      <p class="setting-label">${t('language')}</p>
      <md-menu id="langMenu">
        <md-button slot="trigger" variant="outlined" icon="language">${state.langPref === 'auto' ? t('automatic') : (LANGUAGES.find(l => l.code === state.lang) ?? LANGUAGES[0]).label}</md-button>
        <md-menu-item value="auto" headline="${t('automatic')}" ${state.langPref === 'auto' ? 'selected' : ''}></md-menu-item>
        ${LANGUAGES.map(l => `<md-menu-item value="${l.code}" headline="${l.label}" ${state.langPref === l.code ? 'selected' : ''}></md-menu-item>`).join('')}
      </md-menu>
    </div>

    <div class="setting">
      <p class="setting-label">${t('theme')}</p>
      ${segmentedSet('themeSet', [
        ['system', t('system'), 'brightness_auto'],
        ['light', t('light'), 'light_mode'],
        ['dark', t('dark'), 'dark_mode'],
      ], state.theme)}
    </div>

    <div class="setting">
      <p class="setting-label">${t('angleMode')}</p>
      ${segmentedSet('angleSet', [
        ['deg', t('degrees'), ''],
        ['rad', t('radians'), ''],
      ], state.angle)}
    </div>

    <div class="setting">
      <p class="setting-label">${t('maxHistory')}</p>
      <md-slider id="maxHist" min="5" max="100" step="5" value="${Math.min(100, Math.max(5, Math.round(maxHistory / 5) * 5))}" labeled></md-slider>
    </div>

    <div class="settings-actions">
      <md-button id="clearHistoryBtn" variant="outlined" icon="delete">${t('clearHistory')}</md-button>
      <md-button id="resetSettingsBtn" variant="filled" icon="restart_alt">${t('resetSettings')}</md-button>
    </div>
  </div>`

  document.getElementById('langMenu').addEventListener('select', e => {
    const value = e.detail?.value ?? e.detail?.item?.getAttribute('value')
    if (!value || value === state.langPref) return
    state.langPref = value
    state.lang = value === 'auto' ? resolveBrowserLanguage() : value
    setLanguage(state.lang)
    saveState({ language: state.langPref })
    renderSettings()
  })

  wireSegmented('themeSet', value => {
    state.theme = value
    saveState({ theme: state.theme })
    applyThemeMode(state)
  })

  wireSegmented('angleSet', value => {
    state.angle = value
    saveState({ angle: state.angle })
  })

  const slider = document.getElementById('maxHist')
  slider.addEventListener('change', e => {
    const value = Math.min(100, Math.max(5, Math.round((e.detail?.value ?? slider.value ?? maxHistory) / 5) * 5))
    state.maxHistory = value
    saveState({ maxHistory: value })
  })

  document.getElementById('clearHistoryBtn').addEventListener('click', () => {
    confirmDialog(t('clearHistory'), () => {
      clearHistory()
      notify(t('historyCleared'))
    })
  })

  document.getElementById('resetSettingsBtn').addEventListener('click', () => {
    confirmDialog(t('resetSettings'), () => {
      Object.assign(state, DEFAULTS)
      saveState(DEFAULTS)
      applyThemeMode(state)
      renderSettings()
      notify(t('settingsReset'))
    })
  })
}

addEventListener('languagechange', () => {
  if (state.langPref !== 'auto') return
  state.lang = resolveBrowserLanguage()
  setLanguage(state.lang)
  renderSettings()
})

registerSW({ immediate: true })
setActive('settings')
renderSettings()
