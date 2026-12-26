import en from '../translations/en.json'
import it from '../translations/it.json'
import es from '../translations/es.json'
import fr from '../translations/fr.json'
import de from '../translations/de.json'
import ru from '../translations/ru.json'
import zh from '../translations/zh.json'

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
