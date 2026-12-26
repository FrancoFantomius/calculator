import { evaluate, format } from '../math.js'
import { solveEquation } from './solver.js'

// Desmos-style plot: an equation "a = b" is plotted as a(x) - b(x) so
// its roots are where the curve crosses the x-axis.
let graphView = { cx: 0, cy: 0, scale: 34 } // centre + pixels per unit
export function resetGraphView() { graphView = { cx: 0, cy: 0, scale: 34 } }
export function getGraphView() { return graphView }
export function drawGraph(canvas, input, state) {
  if (!canvas) return
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  canvas.width = w * dpr; canvas.height = h * dpr
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const style = getComputedStyle(document.documentElement)
  const { cx, cy, scale } = graphView
  const px = (x) => w / 2 + (x - cx) * scale
  const py = (y) => h / 2 - (y - cy) * scale
  const xMin = cx - w / 2 / scale, xMax = cx + w / 2 / scale
  const yMin = cy - h / 2 / scale, yMax = cy + h / 2 / scale
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = style.getPropertyValue('--md-sys-color-surface-container') || '#f3edf7'
  ctx.fillRect(0, 0, w, h)
  // Grid: light lines every unit, darker every 5.
  const grid = style.getPropertyValue('--md-sys-color-outline-variant') || '#d0c3d5'
  const axis = style.getPropertyValue('--md-sys-color-on-surface') || '#1d1b20'
  ctx.lineWidth = 1
  for (let x = Math.floor(xMin); x <= xMax; x++) {
    if (x === 0) continue
    ctx.strokeStyle = x % 5 === 0 ? grid : grid; ctx.globalAlpha = x % 5 === 0 ? .9 : .45
    ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), h); ctx.stroke()
  }
  for (let y = Math.floor(yMin); y <= yMax; y++) {
    if (y === 0) continue
    ctx.globalAlpha = y % 5 === 0 ? .9 : .45
    ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(w, py(y)); ctx.stroke()
  }
  ctx.globalAlpha = 1
  // Axes.
  ctx.strokeStyle = axis; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(w, py(0)); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), h); ctx.stroke()
  // Tick labels.
  ctx.fillStyle = axis; ctx.font = '11px Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
  for (let x = Math.floor(xMin); x <= xMax; x++) if (x !== 0) ctx.fillText(String(x), px(x), py(0) + 4)
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
  for (let y = Math.floor(yMin); y <= yMax; y++) if (y !== 0) ctx.fillText(String(y), px(0) - 6, py(y))
  // Axis labels: "x" at the right end of the x-axis, "y" at the top of the y-axis.
  ctx.fillStyle = axis; ctx.font = 'bold 14px Roboto, sans-serif'
  if (py(0) >= 0 && py(0) <= h) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('x', w - 6, py(0) - 4) }
  if (px(0) >= 0 && px(0) <= w) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('y', px(0) + 6, 4) }
  // Curve: sample in screen space so zooming stays smooth.
  // No '=' means the equation is assumed to be "expr = 0", so plot
  // left(x) - right(x) (right defaults to 0) and solve it live as typed.
  const raw = (input?.value || state.equation || '').trim()
  // Solutions as (x, y) points in an md-list under the controls;
  // hidden entirely when there are none or more than 10.
  const renderSolutions = (points) => {
    const list = document.getElementById('solutionList'); if (!list) return
    if (points.length === 0 || points.length > 10) { list.innerHTML = ''; list.style.display = 'none'; return }
    list.style.display = ''
    list.innerHTML = points.map(p => `<md-list-item headline="(${p[0]}, ${p[1]})" interactive></md-list-item>`).join('')
  }
  if (!raw) { renderSolutions([]); return }
  const parts = raw.split('=')
  if (parts.length > 2) { renderSolutions([]); return }
  const [left, right] = parts
  let f
  try {
    f = (x, y = 0) => evaluate(left, { angle: state.angle, x, y }) - (right === undefined ? 0 : evaluate(right, { angle: state.angle, x, y }))
  } catch { renderSolutions([]); return }
  // Implicit equation (contains y): plot F(x, y) = 0 as a curve by
  // scanning each column for y sign changes and bisecting each bracket.
  if (/\by\b/.test(raw)) {
    const axisRoots = (fn) => {
      const roots = [], N = 1000, step = 200 / N
      let prevX = -100, prevY
      try { prevY = fn(prevX) } catch { prevY = NaN }
      for (let i = 1; i <= N; i++) {
        const x = -100 + step * i; let y; try { y = fn(x) } catch { y = NaN }
        if (Number.isFinite(y) && Number.isFinite(prevY) && y * prevY < 0) {
          let a = prevX, b = x, fa = prevY
          for (let k = 0; k < 60; k++) { const m = (a + b) / 2, fm = fn(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm } }
          roots.push((a + b) / 2)
        }
        prevX = x; prevY = y
      }
      return roots
    }
    ctx.strokeStyle = style.getPropertyValue('--md-sys-color-primary') || '#6750a4'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'
    // Stroke each branch as its own segment, breaking whenever a root
    // jumps or vanishes, so the curve stays an outline (never filled).
    const segments = [] // segments[branchIdx] = [[x, y], ...]
    for (let i = 0; i <= 400; i++) {
      const x = xMin + (xMax - xMin) * i / 400, roots = [], N = 80, step = (yMax - yMin) / N
      let prevVal
      try { prevVal = f(x, yMin) } catch { prevVal = NaN }
      for (let j = 1; j <= N; j++) {
        const y = yMin + step * j; let v; try { v = f(x, y) } catch { v = NaN }
        if (Number.isFinite(v) && Number.isFinite(prevVal) && v * prevVal < 0) {
          let a = yMin + step * (j - 1), b = y, fa = prevVal
          for (let k = 0; k < 40; k++) { const m = (a + b) / 2, fm = f(x, m); if (fa * fm <= 0) b = m; else { a = m; fa = fm } }
          roots.push((a + b) / 2)
        }
        prevVal = v
      }
      roots.forEach((y, idx) => {
        const seg = segments[idx] ?? (segments[idx] = [])
        const last = seg[seg.length - 1]
        // Break the segment if this root jumped far from the previous one
        // (e.g. a different branch or a gap in the curve).
        if (last && Math.abs(y - last[1]) > Math.max(1, 2 * step)) seg.push(null)
        seg.push([x, y])
      })
      // End any branch that produced no root in this column.
      for (let idx = roots.length; idx < segments.length; idx++) if (segments[idx]?.length && segments[idx].at(-1) !== null) segments[idx].push(null)
    }
    for (const seg of segments) {
      let started = false
      ctx.beginPath()
      for (const pt of seg) {
        if (!pt) { if (started) { ctx.stroke(); ctx.beginPath(); started = false } continue }
        if (!started) { ctx.moveTo(px(pt[0]), py(pt[1])); started = true } else ctx.lineTo(px(pt[0]), py(pt[1]))
      }
      if (started) ctx.stroke()
    }
    // For an implicit curve "roots" are not single x values: report the
    // axis intercepts as (x, y) points (where the curve crosses each axis).
    try {
      const xs = axisRoots((x) => f(x, 0)), ys = axisRoots((y) => f(0, y))
      const seen = new Set(), points = []
      const add = (x, y) => { const key = `${format(x)}, ${format(y)}`; if (!seen.has(key)) { seen.add(key); points.push([format(x), format(y)]) } }
      xs.forEach(r => add(r, 0)); ys.forEach(r => add(0, r))
      renderSolutions(points)
    } catch { renderSolutions([]) }
    return
  }
  ctx.strokeStyle = style.getPropertyValue('--md-sys-color-primary') || '#6750a4'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'
  ctx.beginPath(); let started = false
  for (let i = 0; i <= 1200; i++) {
    const x = xMin + (xMax - xMin) * i / 1200
    let y; try { y = f(x) } catch { y = NaN }
    if (!Number.isFinite(y) || py(y) < -h || py(y) > 2 * h) { started = false; continue }
    if (!started) { ctx.moveTo(px(x), py(y)); started = true } else ctx.lineTo(px(x), py(y))
  }
  ctx.stroke()
  try {
    // Solve as typed over the full search range, not just the visible window.
    const roots = solveEquation(`${left} = ${right ?? 0}`, { angle: state.angle, range: [-100, 100], samples: 2000 })
    renderSolutions(roots.map(r => [format(r), '0']))
  } catch { renderSolutions([]) }
}
