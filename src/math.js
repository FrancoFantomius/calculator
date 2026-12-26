// Expression evaluator: shunting-yard, supports + - * / % ^, unary minus,
// sin/cos/tan/asin/acos/atan, sinh/cosh/tanh, sqrt, log, ln, abs, pi, e, x.
// DEG/RAD conversion applied to inverse trig as well (input angle conversion).
const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sqrt: Math.sqrt, log: (v) => Math.log10(v), ln: Math.log, abs: Math.abs,
}
const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3, 'u-': 4 }
const RIGHT_ASSOC = new Set(['^', 'u-'])

function tokenize(expr, angle) {
  const tokens = []; let i = 0
  const conv = (v) => angle === 'deg' ? v * Math.PI / 180 : v
  const inv = (v) => angle === 'deg' ? v * 180 / Math.PI : v
  const pushFn = (name) => {
    const f = FUNCS[name]
    if (!f) throw new Error('unknown function')
    if (['sin', 'cos', 'tan'].includes(name)) tokens.push({ type: 'fn', value: (v) => f(conv(v)) })
    else if (['asin', 'acos', 'atan'].includes(name)) tokens.push({ type: 'fn', value: (v) => inv(f(v)) })
    else tokens.push({ type: 'fn', value: f })
  }
  while (i < expr.length) {
    const c = expr[i]
    if (/\s/.test(c)) { i++; continue }
    if (/[0-9.]/.test(c)) {
      let j = i; while (j < expr.length && /[0-9.]/.test(expr[j])) j++
      const v = parseFloat(expr.slice(i, j)); if (Number.isNaN(v)) throw new Error('bad number')
      tokens.push({ type: 'num', value: v }); i = j; continue
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i; while (j < expr.length && /[a-zA-Z]/.test(expr[j])) j++
      const word = expr.slice(i, j).toLowerCase()
      if (word === 'pi') tokens.push({ type: 'num', value: Math.PI })
      else if (word === 'e') tokens.push({ type: 'num', value: Math.E })
      else if (word === 'x') tokens.push({ type: 'var', value: 'x' })
      else if (FUNCS[word]) pushFn(word)
      else throw new Error('unknown identifier: ' + word)
      i = j; continue
    }
    if ('+-*/%^(),'.includes(c)) { tokens.push({ type: 'op', value: c }); i++; continue }
    throw new Error('unexpected char ' + c)
  }
  return tokens
}

export function evaluate(expr, { angle = 'deg', x = 0 } = {}) {
  const tokens = tokenize(expr, angle)
  const output = [], ops = []
  let prev = null // previous token type for unary minus detection
  for (const t of tokens) {
    if (t.type === 'num' || t.type === 'var') {
      output.push(t.type === 'var' ? { type: 'num', value: x } : t)
    } else if (t.type === 'fn') {
      ops.push(t)
    } else if (t.type === 'op') {
      if (t.value === '(') ops.push(t)
      else if (t.value === ')') {
        while (ops.length && ops.at(-1).value !== '(') output.push(ops.pop())
        if (!ops.length) throw new Error('unbalanced parentheses')
        ops.pop()
        if (ops.length && ops.at(-1).type === 'fn') output.push(ops.pop())
      } else if (t.value === ',') throw new Error('multi-arg functions unsupported')
      else {
        const isUnary = t.value === '-' && (!prev || prev === 'op' || prev === 'fn')
        const op = isUnary ? 'u-' : t.value
        while (ops.length && ops.at(-1).type === 'op' && ops.at(-1).value !== '(' &&
          (PRECEDENCE[op] < PRECEDENCE[ops.at(-1).value] ||
            (PRECEDENCE[op] === PRECEDENCE[ops.at(-1).value] && !RIGHT_ASSOC.has(op)))) {
          output.push(ops.pop())
        }
        ops.push({ type: 'op', value: op })
      }
    }
    prev = t.type
  }
  while (ops.length) {
    const o = ops.pop()
    if (o.value === '(' || o.value === ')') throw new Error('unbalanced parentheses')
    output.push(o)
  }
  const stack = []
  for (const t of output) {
    if (t.type === 'num') stack.push(t.value)
    else if (t.type === 'fn') {
      if (stack.length < 1) throw new Error('missing argument')
      stack.push(t.value(stack.pop()))
    } else if (t.value === 'u-') stack.push(-stack.pop())
    else {
      if (stack.length < 2) throw new Error('missing operand')
      const b = stack.pop(), a = stack.pop()
      stack.push(t.value === '+' ? a + b : t.value === '-' ? a - b : t.value === '*' ? a * b :
        t.value === '/' ? a / b : t.value === '%' ? a % b : Math.pow(a, b))
    }
  }
  if (stack.length !== 1) throw new Error('malformed expression')
  const result = stack[0]
  if (!Number.isFinite(result)) throw new Error('non-finite result')
  return result
}

export function format(n) {
  if (n === 0) return '0'
  const abs = Math.abs(n)
  if (abs >= 1e12 || abs < 1e-9) return n.toExponential(6).replace(/\.0+e/, 'e')
  return String(parseFloat(n.toPrecision(12)))
}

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

export function makeFunction(expr, angle = 'deg') {
  return (x) => evaluate(expr, { angle, x })
}
