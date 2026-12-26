import { evaluate } from '../math.js'

// Solve f(x) = 0 numerically: scan for sign changes, bisect, Newton polish.
// Also handles a=b style equations by evaluating left-right.
export function solveEquation(eq, { angle = 'deg', range = [-10, 10], samples = 2000 } = {}) {
  const [left, right] = eq.split('=')
  if (!left || !right || eq.indexOf('=', eq.indexOf('=') + 1) !== -1) throw new Error('expected one =')
  const f = (x) => evaluate(left, { angle, x }) - evaluate(right, { angle, x })
  const roots = []
  let prevX = range[0], prevY
  try { prevY = f(prevX) } catch { prevY = NaN }
  for (let i = 1; i <= samples; i++) {
    const x = range[0] + (range[1] - range[0]) * i / samples
    let y; try { y = f(x) } catch { y = NaN }
    if (Number.isFinite(y) && Number.isFinite(prevY) && y === 0) roots.push(x)
    if (Number.isFinite(y) && Number.isFinite(prevY) && y * prevY < 0) {
      let a = prevX, b = x, fa = prevY
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2, fm = f(m)
        if (fa * fm <= 0) b = m; else { a = m; fa = fm }
      }
      roots.push((a + b) / 2)
    }
    prevX = x; prevY = y
  }
  // Deduplicate within 1e-6
  roots.sort((a, b) => a - b)
  return roots.filter((r, i) => i === 0 || Math.abs(r - roots[i - 1]) > 1e-6)
}
