import en from './i18n/en.json'
import it from './i18n/it.json'
import es from './i18n/es.json'
import fr from './i18n/fr.json'
import de from './i18n/de.json'
import ru from './i18n/ru.json'
import zh from './i18n/zh.json'

export const LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'it', label: 'Italiano' },
  { code: 'es', label: 'Español' }, { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' }, { code: 'ru', label: 'Русский' },
  { code: 'zh', label: '中文' },
]
const dicts = { en, it, es, fr, de, ru, zh }
let current = 'en'
export function setLanguage(code) { current = dicts[code] ? code : 'en'; document.documentElement.lang = current; return t }
export function getLanguage() { return current }
export function t(key) { return dicts[current]?.[key] ?? dicts.en[key] ?? key }
