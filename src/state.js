const KEY = 'calculator-v2'
export function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
export function saveState(patch) {
  const s = { ...loadState(), ...patch }
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}
export function getHistory() { return loadState().history ?? [] }
export function addHistory(expr, result, max = 100) {
  const h = [{ expr, result, at: Date.now() }, ...getHistory()].slice(0, max)
  saveState({ history: h }); return h
}
export function clearHistory() { saveState({ history: [] }) }
export function getMemory() { return loadState().memory ?? 0 }
export function setMemory(v) { saveState({ memory: v }) }
