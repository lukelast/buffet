import { Group, Vector3 } from 'three'
import { clamp, ease, part, pivot, pulse, sides, TAU, type Point, type Sculpt } from './model'

const crimson = 0xc71437
const oxblood = 0x750e32
const ruby = 0xf5353b
const lapel = 0x391e38
const slate = 0x272a46
const ink = 0x1b1529
const hair = 0x293044
const silver = 0xa2b0c3
const skin = 0xe29869
const blush = 0xe0664e
const paper = 0xfff5dc
const gold = 0xffb32e
const shine = 0xffed99
const signPow = (x: number, power: number) => Math.sign(x) * Math.abs(x) ** power
type XY = [number, number]

// Thin, softly bevelled solids for the brass hardware and clipboard.
function slab(m: Sculpt, color: number, [x, y, z]: Point, [w, h, d]: Point) {
  m.form(color, [x, y, z], [w, h, d], 20, (i, j, k) =>
    [signPow(i, 0.286), signPow(j, 0.286), signPow(k, 0.286)])
}

function star(m: Sculpt, [x, y, z]: Point, size: number, face = 1) {
  m.surface((_u, v) => v < 0.51 ? shine : gold, 10, 4, (u, v) => {
    const radius = (Math.round(10 * u) % 2 ? 0.518 : 1) * size * [0, 0.71, 0.915, 1, 0.924][v * 4]!
    const px = x + face * radius * Math.sin(u * TAU)
    const py = y + radius * Math.cos(u * TAU)
    const base = face < 0 ? -chest(px, py) - 0.006 : z
    return [px, py, base + face * (0.381 - v * 0.43) * size]
  })
}

function faceZ(x: number, y: number) {
  const h = y / 0.379
  return 0.362 * (1 - 0.048 * h) * Math.max(0, 1 - Math.abs(h) ** 2.5 -
    Math.abs(x / (0.394 * (1 - 0.103 * h))) ** 2.5) ** 0.4
}

function face(m: Sculpt) {
  m.form(skin, [0, 0, 0], [0.394, 0.379, 0.362], 36, (x, y, z) => {
    const h = signPow(y, 0.8)
    return [signPow(x, 0.8) * (1 - 0.103 * h), h, signPow(z, 0.8) * (1 - 0.048 * h)]
  })
  for (const s of sides) {
    m.form(skin, [s * 0.398, -0.043, -0.002], [0.073, 0.106, 0.06], 14)
    m.form(blush, [s * 0.424, -0.025, 0.044], [0.029, 0.056, 0.015], 12)
    m.surface(blush, 18, 4, (u, v) => {
      const x = s * 0.239 + 0.078 * Math.sin(u * TAU) * v
      const y = -0.127 + 0.034 * Math.cos(u * TAU) * v + 0.121 * (x * s - 0.239)
      return [x, y, faceZ(x, y) + 0.005]
    })
    m.sweep(0xb55343, [[s * 0.122, -0.145, 0.351], [s * 0.156, -0.18, 0.322],
      [s * 0.183, -0.229, 0.302]], 0.009, 8, 7)
  }
  m.form(0xed8053, [0, -0.076, 0.376], [0.081, 0.09, 0.098], 20,
    (x, y, z) => [x * (1 - 0.33 * y), y, z - 0.31 * y])
  m.form(0xffac6d, [-0.026, -0.091, 0.468], [0.019, 0.011, 0.009], 10)
  m.sweep(0xbe6449, [[-0.051, -0.311, 0.248], [0, -0.302, 0.26], [0.051, -0.311, 0.248]], 0.009)
}

function shout(m: Sculpt, open = false) {
  const point = (x: number, y: number, d: number): Point => {
    const a = x * (open ? 0.115 : 0.144)
    const b = -0.206 + (open ? 0.083 : 0.04) * y - 0.036 * x * x
    return [a, b, faceZ(a, b) + d]
  }
  m.surface((_u, v) => v > 0.79 ? 0x9b3b3b : 0x501c32, 26, 9, (u, v) => {
    const r = Math.min(1, v * 1.16)
    return point(r * signPow(Math.sin(u * TAU), 0.81), r * signPow(Math.cos(u * TAU), 0.81),
      v === 1 ? -0.004 : 0.014)
  })
  m.surface(0xfb6876, 18, 4, (u, v) => point(0.61 * Math.sin(u * TAU) * v,
    -0.509 + 0.246 * Math.cos(u * TAU) * v, 0.019))
  m.surface(paper, 24, 6, (u, v) => point(0.851 * signPow(Math.sin(u * TAU), 0.78) * v,
    (open ? 0.514 : 0) + (open ? 0.216 : 0.662) * signPow(Math.cos(u * TAU), 0.74) * v, 0.026))
}

function pompadour(m: Sculpt) {
  m.surface((_u, v) => v < 0.123 ? slate : hair, 48, 20, (u, v) => {
    const a = TAU * u
    const c = Math.cos(a)
    const end = -0.43 + 0.998 * ease((c + 0.21) / 0.953)
    const y = Math.sin(Math.asin(end) * (1 - v) + 1.57 * v)
    const r = Math.sqrt(1 - y * y) * (v === 0 ? 0.721 : 1)
    return [0.434 * r * Math.sin(a), 0.462 * y, 0.433 * r * c - 0.041]
  })
  for (const s of sides) {
    // Swept silver wings are visible around the ears and from behind.
    m.sweep(hair, [[s * 0.366, -0.105, 0.139], [s * 0.352, 0.134, 0.158],
      [s * 0.315, 0.281, 0.021], [s * 0.297, 0.329, -0.19]],
    t => 0.087 * Math.sin(Math.PI * t) ** 0.52, 14, 12)
    for (let i = 0; i < 3; i++) {
      const h = i * 0.039
      m.sweep(i === 1 ? 0xd6dfdf : silver, [[s * 0.36, 0.024 + h, 0.191], [s * 0.417, 0.068 + h, 0.112],
        [s * (0.414 - h * 0.4), 0.124 + h, -0.074], [s * (0.308 - 0.57 * h), 0.161 + h, -0.298],
        [s * 0.091, 0.172 + h, -0.407]], t => 0.039 * Math.sin(Math.PI * t) ** 0.57, 17, 9)
    }
  }
  // High, swept-back quiff with a prominent single white streak.
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.124
    const rise = -0.028 * i * i + 0.01 * i
    const ridge: Point[] = [[x - 0.031, 0.179, 0.14], [x + 0.033, 0.363 + rise, 0.272],
      [x + 0.092, 0.486 + rise, 0.159], [x + 0.087, 0.452 + rise, -0.055],
      [x + 0.033, 0.341 + rise, -0.262], [x - 0.023, 0.159, -0.397 + Math.abs(x) * 0.353]]
    m.sweep(i % 2 ? 0x383e56 : hair, ridge,
      t => (0.176 - 0.133 * t) * Math.sin(Math.PI * t) ** 0.58, 22, 14)
  }
  m.sweep(0xe1e4d8, [[-0.054, 0.26, 0.342], [-0.008, 0.441, 0.361], [0.046, 0.575, 0.222],
    [0.063, 0.594, 0.131], [0.047, 0.552, -0.026], [0.007, 0.412, -0.207]],
  t => 0.041 * Math.sin(Math.PI * t) ** 0.64, 24, 10)
}

function spectacles(m: Sculpt) {
  for (const s of sides) {
    m.surface((_u, v) => v > 0.36 && v < 0.53 ? 0x52425b : ink, 32, 8, (u, v) => {
      const x = signPow(Math.sin(u * TAU), 0.556)
      const y = signPow(Math.cos(u * TAU), 0.556)
      const r = 0.019 * Math.cos(v * TAU)
      return [s * 0.169 + x * (0.128 + r), 0.016 + y * (0.091 + r) + s * x * 0.015,
        0.412 - s * 0.042 * x - 0.018 * x * x + 0.021 * Math.sin(v * TAU)]
    })
    m.form(gold, [s * 0.299, 0.088, 0.373], [0.018, 0.017, 0.016], 10)
    m.sweep(ink, [[s * 0.291, 0.088, 0.355], [s * 0.391, 0.092, 0.25], [s * 0.421, 0.042, 0.014]], 0.022)
  }
  m.sweep(ink, [[-0.056, 0.025, 0.425], [0, 0.037, 0.438], [0.056, 0.025, 0.425]], 0.018)
}

function eyes(m: Sculpt, dizzy = false) {
  for (const s of sides) {
    m.form(paper, [s * 0.155, 0.023, 0.331], [0.111, 0.092, 0.062], 18,
      (x, y, z) => [x, y + s * 0.204 * x, z - s * 0.418 * x])
    if (dizzy) {
      const spiral: Point[] = []
      for (let j = 0; j <= 20; j++) {
        const t = j / 20
        const a = TAU * 1.786 * t
        const x = 0.075 * (1 - t) * Math.sin(a)
        spiral.push([s * 0.155 + x, 0.022 + 0.068 * (1 - t) * Math.cos(a), 0.399 - s * x * 0.28 - 0.014 * (1 - t) ** 2])
      }
      m.sweep(ink, spiral, 0.009, 28, 7)
    } else {
      m.form(0x673333, [s * 0.129, 0.011, 0.39], [0.054, 0.059, 0.019], 14)
      m.form(ink, [s * 0.128, 0.017, 0.4], [0.045, 0.049, 0.018], 14)
      m.form(0xffffff, [s * 0.128 - 0.014, 0.037, 0.415], [0.013, 0.015, 0.009], 10)
    }
  }
}

// Horizontal sections of a fitted blazer with a rolled lower hem and broad shoulders.
const jacket: Point[] = [
  [0.617, 0.158, 0.145], [0.631, 0.349, 0.252], [0.65, 0.377, 0.284],
  [0.687, 0.381, 0.29], [0.765, 0.355, 0.283], [0.865, 0.337, 0.277],
  [0.966, 0.35, 0.286], [1.096, 0.397, 0.315], [1.216, 0.438, 0.329],
  [1.292, 0.453, 0.319], [1.371, 0.423, 0.287], [1.432, 0.314, 0.231],
  [1.46, 0.122, 0.124], [1.48, 0.001, 0.001],
]

function chest(x: number, y: number) {
  const i = Math.max(1, jacket.findIndex(row => row[0] >= y))
  const [bottom, a, b] = jacket[i - 1]!
  const [top, c, d] = jacket[i]!
  const t = clamp((y - bottom) / (top - bottom))
  return (b + (d - b) * t) * Math.sqrt(Math.max(0, 1 - (x / (a + (c - a) * t)) ** 2))
}

function uniform(m: Sculpt) {
  m.surface((_u, v) => v < 0.106 ? oxblood : crimson, 44, jacket.length - 1, (u, v) => {
    const [y, w, d] = jacket[Math.round(v * (jacket.length - 1))]!
    return [w * Math.sin(u * TAU), y, d * Math.cos(u * TAU)]
  })
  m.form(slate, [0, 0.679, 0], [0.306, 0.144, 0.231], 18)
  // Project every piece of fabric onto the jacket so it wraps the torso.
  function cloth(color: number, path: XY[], pad: number) {
    const center = path.reduce<XY>((a, p) => [a[0] + p[0] / path.length, a[1] + p[1] / path.length], [0, 0])
    m.surface(color, path.length * 4, 6, (u, v) => {
      const index = Math.round(path.length * u * 4) / 4
      const j = Math.floor(index)
      const from = path[j]!
      const to = path[(j + 1) % path.length]!
      const value = (i: 0 | 1) => (from[i] + (to[i] - from[i]) * (index - j)) * v + center[i] * (1 - v)
      const x = value(0)
      const y = value(1)
      return [x, y, chest(x, y) + pad + 0.009 * (1 - v)]
    })
  }
  cloth(paper, [[-0.185, 1.39], [0.185, 1.39], [0, 0.901]], 0.008)
  cloth(gold, [[-0.036, 1.274], [0.036, 1.274], [0.061, 1.069], [0, 0.904], [-0.061, 1.069]], 0.024)
  m.form(0xf39624, [0, 1.292, 0.35], [0.071, 0.062, 0.038], 14, (x, y, z) => [x * (1 + y * 0.26), y, z])
  for (const s of sides) {
    const cut = (points: XY[]) => points.map<XY>(([x, y]) => [x * s, y])
    const fabric = (points: XY[]) => s < 0 ? cut(points).reverse() : points
    cloth(lapel, fabric([[0, 0.882], [0.174, 1.421], [0.296, 1.289], [0.207, 1.255], [0.276, 1.216]]), 0.038)
    cloth(paper, fabric([[0, 1.361], [0.166, 1.4], [0.119, 1.232]]), 0.049)
    const line = cut([[0.007, 0.913], [0.124, 1.048], s < 0 ? [0.263, 1.211] : [0.174, 1.11]])
    m.sweep(gold, line.map(([x, y]) => [x, y, chest(x, y) + 0.046]), 0.009, 13, 7)
    m.sweep(oxblood, cut([[0.171, 0.829], [0.243, 0.848], [0.304, 0.872]]).map(([x, y]) =>
      [x, y, chest(x, y) + 0.006]), 0.019)
  }
  for (const y of [0.747, 0.864]) {
    m.form(gold, [0, y, chest(0, y) + 0.008], [0.035, 0.035, 0.019], 12)
    m.form(shine, [-0.008, y + 0.009, chest(0, y) + 0.024], [0.011, 0.012, 0.005], 8)
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 0.158
    const y = i ? 1.221 : 1.25
    star(m, [x, y, 0], i ? 0.069 : 0.099, -1)
  }
  m.sweep(oxblood, [[0, 0.634, -0.256], [0, 0.692, -0.291], [0, 0.885, -0.277], [0, 1.105, -0.317]], 0.009)
}

function nameTag(m: Sculpt) {
  slab(m, gold, [0, 0, 0], [0.119, 0.056, 0.014])
  slab(m, shine, [0, 0, 0.012], [0.107, 0.043, 0.005])
  star(m, [-0.066, 0, 0.021], 0.034)
  slab(m, oxblood, [0.033, 0.012, 0.019], [0.057, 0.009, 0.003])
  slab(m, 0xad6731, [0.017, -0.015, 0.019], [0.041, 0.005, 0.003])
}

function clipboard(m: Sculpt) {
  slab(m, 0x124153, [0, 0, 0], [0.189, 0.256, 0.024])
  slab(m, paper, [0, -0.01, 0.026], [0.162, 0.218, 0.006])
  slab(m, gold, [0, 0.204, 0.046], [0.098, 0.034, 0.019])
  m.form(gold, [0, 0.242, 0.045], [0.052, 0.041, 0.013], 12)
  m.form(0x124153, [0, 0.246, 0.055], [0.021, 0.017, 0.008], 10)
  for (let i = 0; i < 3; i++) {
    const y = 0.115 - i * 0.083
    slab(m, slate, [-0.104, y, 0.032], [0.024, 0.024, 0.004])
    slab(m, paper, [-0.104, y, 0.036], [0.017, 0.017, 0.003])
    slab(m, 0x85818d, [0.034, y, 0.035], [0.093, 0.009, 0.003])
    if (i !== 2) m.sweep(0x15976b, [[-0.131, y + 0.016, 0.041], [-0.108, y - 0.009, 0.043],
      [-0.072, y + 0.039, 0.041]], 0.01, 8, 6)
  }
  for (const s of sides) m.sweep(ruby, [[0.075 - 0.047 * s, -0.202, 0.042],
    [0.075, -0.153, 0.042], [0.075 + 0.049 * s, -0.107, 0.042]], 0.014)
  // The tips of the gripping fingers curl around the outside edge.
  m.form(skin, [-0.133, -0.069, -0.092], [0.095, 0.106, 0.089], 16)
  m.form(skin, [-0.072, -0.023, -0.072], [0.082, 0.051, 0.048], 12)
  for (let i = 0; i < 3; i++) m.form(skin, [-0.171, -0.046 - i * 0.044, 0.013],
    [0.059, 0.029, 0.048], 10)
  m.form(gold, [-0.188, -0.088, 0.054], [0.021, 0.031, 0.011], 10)
}

function sleeve(m: Sculpt) {
  m.sweep(crimson, [[0, 0.126, 0], [0, 0.005, 0], [0.023, -0.253, -0.042], [0, -0.411, 0.107],
    [0, -0.476, 0.172]], t => 0.137 * Math.sin(Math.PI * t) ** 0.39 * (1.147 - 0.426 * t), 20, 14)
  const cuff = (x: number, y: number, z: number): Point => [x, y + z * 0.826, z - y * 0.416]
  m.form(oxblood, [0, -0.412, 0.119], [0.109, 0.077, 0.099], 16, cuff)
  m.form(paper, [0, -0.452, 0.158], [0.095, 0.072, 0.084], 16, cuff)
  m.form(gold, [0.101, -0.41, 0.121], [0.012, 0.024, 0.024], 10)
}

function fist(m: Sculpt, index = false) {
  m.form(skin, [0, 0, 0], [0.108, 0.1, 0.113], 16)
  m.form(skin, [-0.079, 0.049, 0.046], [0.052, 0.058, 0.071], 12)
  for (const i of [-1, 0, 1]) {
    const point = index && i === -1
    m.form(skin, [i * 0.056, point ? 0.077 : -0.006, point ? 0.129 : 0.08],
      [0.042, point ? 0.143 : 0.071, 0.052], 12, (x, y, z) => [x, y, z + (point ? 0.451 * y : 0)])
  }
  m.form(gold, [0.056, 0.039, 0.103], [0.041, 0.02, 0.032], 10)
}

function shoe(m: Sculpt) {
  m.form(ink, [0, 0.057, 0.061], [0.152, 0.053, 0.225], 16)
  m.form(0x372439, [0, 0.112, 0.062], [0.146, 0.106, 0.217], 18,
    (x, y, z) => [x, y * (1 - z * 0.277), z])
  m.sweep(lapel, [[-0.111, 0.142, 0.143], [0, 0.199, 0.121], [0.111, 0.142, 0.143]], 0.026)
  m.form(gold, [0, 0.193, 0.14], [0.066, 0.017, 0.021], 12)
}

const down = new Vector3(0, -1, 0)
const delta = new Vector3()

export class Manager {
  readonly root = new Group()
  private body = pivot(this.root)
  private head = pivot(this.body, 0, 1.742, 0)
  private quiff = part(this.head, 'manager hair', pompadour)
  private frames = part(this.head, 'manager frames', spectacles, true)
  private gaze = part(this.head, 'manager eyes', eyes, true)
  private dazed = part(this.head, 'manager dazed', m => eyes(m, true))
  private blink = part(this.head, 'manager squint', m => {
    for (const s of sides) m.sweep(ink, [[s * 0.079, 0.017, 0.364], [s * 0.146, 0.008, 0.355],
      [s * 0.233, 0.039, 0.326]], 0.011)
  })
  private jaw = part(this.head, 'manager mouth', shout, false, m => shout(m, true))
  private limbs = sides.map(s => {
    const arm = pivot(this.body, s * 0.416, 1.275, 0)
    part(arm, 'manager sleeve', sleeve).scale.x = s
    const hand = s > 0 ? part(arm, 'manager grip', fist, false, m => fist(m, true)) : null
    hand?.position.set(0, -0.501, 0.228)
    const board = s < 0 ? part(arm, 'manager checklist', clipboard) : null
    const brow = part(this.head, 'manager brow', m => {
      m.sweep(hair, [[-0.136, -0.014, 0.034], [-0.088, 0.005, 0.029], [0.041, 0.009, -0.021],
        [0.151, -0.032, -0.084]], t => 0.048 * Math.sin(Math.PI * t) ** 0.48 * (1.549 - 1.222 * t), 15, 12)
    })
    brow.scale.x = s
    const leg = part(this.root, 'manager tailoring', m => {
      m.form(slate, [0, -0.494, 0], [0.126, 0.642, 0.127], 18,
        (x, y, z) => [x, y, z + 0.247 * (1 - y * y)])
      m.form(ink, [0, -0.924, 0.006], [0.119, 0.082, 0.122], 14)
    })
    const boot = part(this.root, 'manager shoes', shoe, true)
    return { s, arm, hand, board, brow, leg, boot }
  })
  private clock = 0
  private phase = 0

  constructor() {
    part(this.body, 'manager blazer', uniform)
    const tag = part(this.body, 'manager badge', nameTag, true)
    tag.position.set(0.253, 1.12, 0.281)
    tag.rotation.y = 0.562
    part(this.head, 'manager face', face)
    this.update(0, 0, 0, 0)
  }

  update(time: number, speed: number, angry: number, stun: number, windup = 0, pounce = 0) {
    const dt = Math.min(0.1, Math.max(0, time - this.clock))
    this.clock = time
    const air = Math.sin(pounce * Math.PI)
    const coil = pounce > 0 ? 1 - ease(pounce / 0.237) : ease(windup)
    const grab = pulse(pounce, 0, 0.368, 1)
    const fury = clamp(angry + windup + pounce) * (1 - stun)
    const run = clamp(speed * 3) * (1 - air) * (1 - coil)
    this.phase += run * dt * (7.9 + 6.33 * speed)
    const step = Math.sin(this.phase) * run
    const lift = Math.cos(this.phase) * run
    const pace = 0.184 + speed * 0.134
    const breathe = Math.sin(time * 3.6)
    const shake = Math.sin(time * 36) * coil
    const wobble = Math.sin(time * 8) * stun
    const check = pulse(time % 5.6, 2.62, 3.33, 4.23) * (1 - clamp(fury + speed + stun))
    const warn = (1 - clamp(speed * 3)) * fury * (1 - clamp(windup * 1.8 + pounce * 10 + coil))
    this.body.position.set(0.032 * step + 0.014 * shake, 0.076 * step ** 2 + 0.012 * breathe +
      0.221 * air - 0.071 * stun, -0.113 * coil)
    this.body.rotation.set(0.126 * speed + 0.058 * fury + 0.133 * coil + 0.256 * grab,
      -0.108 * step + 0.085 * check, 0.072 * step + 0.155 * wobble + 0.017 * shake)
    this.body.scale.set(1 + 0.15 * coil, 1 - 0.173 * coil + 0.048 * grab, 1 + 0.103 * coil)
    this.head.rotation.set(-0.097 * speed + 0.058 * fury - 0.156 * stun - 0.332 * grab + 0.318 * check,
      0.092 * step - 0.357 * check, -0.068 * step + 0.116 * wobble + 0.096 * check)
    this.quiff.rotation.set(-0.112 * speed - 0.073 * grab, 0, -0.066 * step + 0.073 * wobble)
    this.quiff.scale.y = 1 + 0.042 * lift - 0.093 * coil + 0.046 * air
    this.frames.rotation.z = -0.183 * stun + 0.02 * shake
    this.frames.position.y = 0.009 - 0.039 * stun + 0.006 * lift
    const blink = pulse(time % 3.39, 2.072, 2.142, 2.22)
    this.dazed.visible = stun > 0.111
    this.blink.visible = blink > 0.464 && !this.dazed.visible
    this.gaze.visible = !this.blink.visible && !this.dazed.visible
    this.gaze.scale.y = 1 - 0.159 * fury - 0.36 * blink
    this.jaw.morphTargetInfluences![0] = clamp(0.129 * stun + 0.529 * coil + 0.712 * grab +
      fury * (0.46 + 0.39 * Math.sin(time * 14.3)))
    for (const { s, arm, hand, board, brow, leg, boot } of this.limbs) {
      brow.position.set(s * 0.171, 0.149 - 0.033 * fury + 0.014 * s * breathe + 0.023 * stun, 0.37)
      brow.rotation.z = s * (0.205 + 0.256 * fury - 0.474 * stun - 0.302 * check)
      const heel = Math.max(0, lift * s)
      boot.position.set(s * (0.176 + 0.065 * coil), 0.168 * heel + 0.074 * step ** 2 +
        air * (0.284 + 0.087 * s), pace * step * s - air * (0.259 + 0.139 * s))
      boot.rotation.set(-0.265 * step * s + 0.292 * heel + air * (0.46 + 0.212 * s), s * 0.118, 0)
      leg.position.set(s * 0.157, 0.715, 0).multiply(this.body.scale).applyQuaternion(this.body.quaternion)
        .add(this.body.position)
      delta.set(0, 0.153, -0.014).applyQuaternion(boot.quaternion).add(boot.position).sub(leg.position)
      leg.scale.y = delta.length()
      leg.quaternion.setFromUnitVectors(down, delta.normalize())
      if (board) {
        arm.rotation.set(-0.24 - 0.224 * step - 0.503 * check + 0.244 * coil + 0.633 * grab,
          -0.13 + 0.42 * check, -0.368 - 0.236 * fury - 0.55 * stun + 0.334 * check)
        board.position.set(0.093, -0.431, 0.295)
        board.rotation.set(0.083 - 0.124 * check, -0.121, 0.293 + 0.11 * step - 0.397 * check)
      } else if (hand) {
        const swing = 0.61 * step - 0.309 * fury + 0.924 * coil
        arm.rotation.set(swing * (1 - grab) - 1.142 * grab - 0.799 * warn, 0.116 - 0.315 * grab,
          0.249 + 0.097 * speed + 0.624 * stun + 0.35 * coil + 0.259 * warn)
        hand.morphTargetInfluences![0] = clamp(warn + 0.341 * fury + 0.659 * grab)
        hand.rotation.x = 1.055 * grab + 0.193 * warn * Math.sin(time * 17)
      }
    }
  }
}
