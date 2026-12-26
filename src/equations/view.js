import { t } from '../i18n.js'
import { saveState } from '../state.js'
import { drawGraph, resetGraphView, getGraphView } from './graph.js'

// Desmos-style view: the equation sits on top of a pannable, zoomable
// grid plot. An equation "a = b" is plotted as a(x) - b(x) so its
// roots are where the curve crosses the x-axis.
export function renderEquations(main, state) {
  let root = main.querySelector('.graph-top')
  if (!root) {
    main.innerHTML = `
  <div class="graph-top">
    <md-text-field label="${t('equation')}" supporting-text="${t('equationPlaceholder')}" value="${state.equation}" id="eqInput" autocomplete="off" autocorrect="off" spellcheck="false"></md-text-field>
  </div>
  <canvas id="graphCanvas" class="graph-canvas" aria-label="${t('equations')}"></canvas>
  <div class="graph-controls">
    <md-icon-button id="zoomIn" variant="tonal" icon="add" aria-label="${t('zoomIn')}"></md-icon-button>
    <md-icon-button id="zoomOut" variant="tonal" icon="remove" aria-label="${t('zoomOut')}"></md-icon-button>
    <md-icon-button id="zoomReset" variant="tonal" icon="home" aria-label="${t('home')}"></md-icon-button>
  </div>
  <md-list id="solutionList"></md-list>`
  }
  const input = document.getElementById('eqInput')
  const canvas = document.getElementById('graphCanvas')
  const draw = () => drawGraph(canvas, input, state)
  // md-text-field's inner <input> has no autocomplete handling, so turn it
  // off on the rendered element (also on focus, before any suggestion shows).
  const disableAutocomplete = () => {
    const inner = input.inputElement || input.shadowRoot?.querySelector('input')
    if (inner) { inner.setAttribute('autocomplete', 'off'); inner.setAttribute('autocorrect', 'off'); inner.setAttribute('spellcheck', 'false') }
  }
  if (!input.dataset.wired) {
    input.dataset.wired = '1'
    if (document.activeElement !== input) input.value = state.equation
    disableAutocomplete(); input.addEventListener('focus', disableAutocomplete)
    input.updateComplete?.then(disableAutocomplete)
    input.addEventListener('input', () => { state.equation = input.value; saveState({ equation: state.equation }); draw() })
  }
  if (!canvas.dataset.wired) {
    canvas.dataset.wired = '1'
    document.getElementById('zoomIn').addEventListener('click', () => { const v = getGraphView(); v.scale = Math.min(v.scale * 1.4, 2000); draw() })
    document.getElementById('zoomOut').addEventListener('click', () => { const v = getGraphView(); v.scale = Math.max(v.scale / 1.4, 2); draw() })
    document.getElementById('zoomReset').addEventListener('click', () => { resetGraphView(); draw() })
    // Drag to pan; wheel to zoom around the cursor, like Desmos.
    let dragging = false, lastX = 0, lastY = 0
    canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId) })
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return
      const v = getGraphView()
      v.cx -= (e.clientX - lastX) / v.scale
      v.cy += (e.clientY - lastY) / v.scale
      lastX = e.clientX; lastY = e.clientY; draw()
    })
    canvas.addEventListener('pointerup', () => dragging = false)
    canvas.addEventListener('pointercancel', () => dragging = false)
    canvas.addEventListener('wheel', e => {
      e.preventDefault()
      const v = getGraphView()
      const rect = canvas.getBoundingClientRect()
      const wx = v.cx + (e.clientX - rect.left - rect.width / 2) / v.scale
      const wy = v.cy - (e.clientY - rect.top - rect.height / 2) / v.scale
      v.scale = Math.min(Math.max(v.scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 2), 2000)
      v.cx = wx - (e.clientX - rect.left - rect.width / 2) / v.scale
      v.cy = wy + (e.clientY - rect.top - rect.height / 2) / v.scale
      draw()
    }, { passive: false })
    addEventListener('resize', () => { if (state.view === 'equations') draw() })
  }
  draw()
}
