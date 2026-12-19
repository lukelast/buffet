import { drops, goodRadius, perfectRadius, type Dessert } from '../game/dessert'
import art from './dessert.svg?raw'

// Match the SVG's viewBox. One unit of simulation width is a 96px layer.
const xPos = (x: number) => 190 + 96 * x
const element = (id: string) => document.getElementById(id)!
function attr(id: string, name: string, value: string | number) {
  const node = element(id)
  if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value))
}
const visible = (id: string, show: boolean) => attr(id, 'display', show ? 'inline' : 'none')
const position = (id: string, x: number, y: number, width = 1, angle = 0, height = 1) =>
  attr(id, 'transform', `translate(${xPos(x)} ${y}) rotate(${angle}) scale(${width} ${height})`)

export function initDessert() {
  element('stack-track').innerHTML = art
}

export function drawDessert(dessert: Dessert, cake: boolean, swingAge: number, reduce: boolean) {
  const { layers, top, x, placed, impact, falling, fall } = dessert
  const missed = impact?.grade === 'miss'
  const done = placed === drops || missed
  const age = impact ? impact.age + swingAge : 1
  const squash = reduce ? 0 : Math.sin(Math.min(1, age / .19) * Math.PI)
  const surface = 85 - placed * 19
  attr('stack-track', 'class', cake ? 'cake' : 'pancakes')
  position('dessert-plate', layers[0]!.x, 0)
  for (const [i, id] of ['lower-layer', 'upper-layer'].entries()) {
    const layer = layers[i + 1]
    visible(id, !!layer)
    if (layer) position(id, layer.x, 85 - i * 19, layer.width, 0, i === placed - 1 ? 1 - squash * .18 : 1)
  }

  visible('drop-zone', !done)
  visible('drop-arrow', !done && !falling)
  visible('incoming-layer', !done)
  if (!done) {
    position('drop-zone', top.x, 0)
    for (const [id, radius] of [['drop-green', goodRadius], ['drop-gold', perfectRadius]] as const) {
      const half = 96 * radius * top.width
      attr(id, 'x', -half)
      attr(id, 'width', 2 * half)
      attr(id, 'height', surface - 8)
      attr(id, 'y', 5)
    }
    attr('drop-star', 'transform', 'translate(0 ' + (surface - 14) + ')')
    const start = placed ? 44 : 31
    const distance = Math.abs(x - top.x) / top.width
    position('drop-arrow', x, start - 1)
    attr('drop-arrow', 'fill', distance <= perfectRadius ? '#ffde15' : distance <= goodRadius ? '#61ff9c' : '#fffde2')
    visible('plain', placed === 0)
    visible('topped', placed > 0)
    position('incoming-layer', x, start + fall * fall * (surface - start), top.width)
  }

  visible('layer-note', !done && placed === 1)
  if (!done && placed === 1) {
    const note = top.width === 1 ? 'Perfect!' : 'Clipped!'
    if (element('layer-note').textContent !== note) element('layer-note').textContent = note
    attr('layer-note', 'fill', top.width === 1 ? '#ffdf45' : '#fff7dc')
  }

  const t = Math.min(1, age / .39)
  visible('landing-stars', !reduce && t < 1 && impact?.grade === 'perfect')
  visible('overhang', !reduce && t < 1 && impact?.grade === 'bite')
  if (!impact || t >= 1 || reduce) return
  const side = Math.sign(impact.x - top.x)
  if (missed) {
    visible('incoming-layer', true)
    position('incoming-layer', impact.x + side * t * .5, surface + t * t * 100, impact.width, side * t * 100)
  } else if (impact.grade === 'bite') {
    const edge = top.x + side * impact.width / 2
    position('overhang', edge + side * t * .57, surface + 19 + t * t * 95, impact.width - top.width, side * t * 130)
  } else {
    position('landing-stars', top.x, surface + 13 - 12 * t, .75 + t * .6)
    attr('landing-stars', 'opacity', 1 - t * t)
  }
}
