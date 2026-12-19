import { Group } from 'three'
import { clamp, ease, part, pulse, sides, TAU, type Point, Sculpt } from './model'

export const skin = (lady: boolean) => lady ? 0xffbea0 : 0xf29a64
export const ivory = 0xfff6dc
export const gold = 0xffbf36
export const navy = 0x233354
export const blue = 0x097dd9
const brown = 0x512735
const chestnut = 0x773929
const honey = 0xed9235
const butter = 0xffcc55
const plum = 0x76173c
const ink = 0x271527
const pi = Math.PI

// The features follow the curvature of the cheeks, including when the jaw opens.
function depth(x: number, y: number) {
  const h = y / 0.399
  return 0.398 * (1 - 0.046 * h) * Math.sqrt(Math.max(0, 1 - h * h - (x / (0.43 * (1 - 0.12 * h))) ** 2))
}

function complexion(m: Sculpt, lady: boolean) {
  const tone = skin(lady)
  m.form(tone, [0, 0, 0], [0.43, 0.399, 0.398], 48,
    (x, y, z) => [x * (1 - 0.12 * y), y, z * (1 - 0.046 * y)])
  if (!lady) {
    // Carve a broad curve into the beard under each cheek and up the sideburns.
    m.surface((_u, v) => v < 0.16 ? brown : 0x65302a, 64, 13, (u, v) => {
      const a = u * TAU
      const t = Math.acos(Math.cos(a))
      const top = -0.258 - 0.207 * pulse(t, 0.21, 0.76, 1.31)
        + 0.587 * pulse(t, 0.89, 1.322, 1.57) - 0.741 * ease((t - 1.25) / 0.66)
      const y = -0.99999 + (top + 1) * Math.sin(v * pi / 2)
      const r = Math.sqrt(1 - y * y)
      const pad = 0.451 - 0.015 * v ** 16
      return [pad * Math.sin(a) * r * (1 - 0.12 * y), y * (pad - 0.03),
        (pad - 0.03) * Math.cos(a) * r * (1 - 0.046 * y)]
    })
  }
  for (const s of sides) {
    if (!lady) {
      m.form(tone, [s * 0.427, -0.047, -0.009], [0.079, 0.105, 0.061], 16)
      m.form(0xe16d54, [s * 0.449, -0.041, 0.04], [0.035, 0.057, 0.019], 12)
    }
    m.surface(lady ? 0xfa7c76 : 0xec6850, 24, 5, (u, v) => {
      const x = s * 0.266 + 0.071 * v * Math.sin(u * TAU)
      const y = -0.103 + 0.032 * v * Math.cos(u * TAU) + 0.11 * s * (x - s * 0.266)
      return [x, y, depth(x, y) + 0.006 - 0.004 * v * v]
    })
    if (lady) {
      m.form(gold, [s * 0.439, -0.115, 0.181], [0.039, 0.041, 0.032], 14)
      m.form(ivory, [s * 0.439, -0.106, 0.201], [0.022, 0.023, 0.016], 12)
      m.surface(gold, 24, 8, (u, v) => {
        const r = 0.063 + 0.0135 * Math.cos(v * TAU)
        return [s * 0.443 + r * Math.cos(u * TAU), -0.181 + 1.18 * r * Math.sin(u * TAU),
          0.206 + 0.014 * Math.sin(v * TAU) - s * 0.025 * Math.cos(u * TAU)]
      })
      if (s > 0) m.form(0x72333b, [0.216, -0.167, depth(0.216, -0.167)], [0.011, 0.012, 0.012], 10)
    }
  }
  m.form(lady ? 0xff9273 : 0xf37751, [0, -0.054, 0.399],
    lady ? [0.055, 0.045, 0.045] : [0.093, 0.074, 0.082], 22)
}

function eyes(m: Sculpt, lady: boolean) {
  const radii = [0.001, 0.26, 0.48, 0.554, 0.565, 0.65, 0.713, 0.724, 0.9, 0.923, 0.981, 1]
  for (const s of sides) {
    const project = (u: number, r: number): Point => {
      const x = s * (0.142 + 0.014 * r ** 3) + 0.097 * Math.sin(u * TAU) * r
      const y = 0.022 + 0.109 * Math.cos(u * TAU) * r + (lady ? 0.121 * (s * x - 0.142) : 0)
      return [x, y, depth(x, y) + 0.004 + 0.054 * Math.sqrt(1 - r * r)]
    }
    m.surface((u, v) => {
      const dark = Math.cos(u * TAU) > -0.23
      if (v < 0.32) return 0x190f21
      if (v < 0.6) return lady ? (dark ? 0x10546a : 0x21bac1) : (dark ? 0x6c3433 : 0xb9612e)
      return v < 0.78 ? 0xfffae9 : ink
    }, 32, 11, (u, v) => project(u, radii[Math.round(11 * v)]!), 0)
    m.form(0xffffff, project(-0.102, 0.343), [0.021, 0.023, 0.011], 14)
    m.form(0xffffce, project(0.384, 0.4), [0.01, 0.011, 0.008], 10)
    if (lady) m.sweep(ink, [[s * 0.205, 0.077, 0.377], [s * 0.242, 0.073, 0.343],
      [s * 0.275, 0.111, 0.312]], t => 0.021 * Math.sin(pi * t) * (1.57 - 1.31 * t))
  }
}

function glasses(m: Sculpt) {
  for (const s of sides) {
    m.surface((_u, v) => v > 0.42 && v < 0.6 ? 0xc42345 : plum, 44, 10, (u, v) => {
      const a = u * TAU
      const c = Math.cos(a)
      const sin = Math.sin(a)
      const wing = Math.max(0, sin + c - 0.66) ** 3
      const thickness = 0.0155 + c * 0.005 + 0.019 * wing
      const r = thickness * Math.cos(v * TAU)
      const x = 0.165 + (0.132 + r) * sin + 0.106 * wing
      const y = 0.012 + (0.119 + r) * c + 0.015 * sin + 0.087 * wing
      return [s * x, y, 0.439 - 0.822 * x * x + s * 0.017 * Math.sin(v * TAU)]
    })
    m.sweep(plum, [[s * 0.306, 0.112, 0.357], [s * 0.404, 0.087, 0.236],
      [s * 0.447, 0.057, 0.024]], 0.023)
    m.form(gold, [s * 0.303, 0.13, 0.384], [0.012, 0.012, 0.008], 10)
  }
  m.sweep(plum, [[-0.041, 0.008, 0.437], [0, 0.021, 0.457], [0.041, 0.008, 0.437]], 0.016)
}

function smile(m: Sculpt, lady: boolean, open: boolean, sad = false) {
  const radius = sad ? 0.027 : open ? 0.111 : 0.047
  const width = sad ? 0.101 : open ? 0.156 : 0.146
  const top = sad ? -0.147 : open ? -0.094 : -0.123
  const arch = sad ? -0.044 : open ? 0.033 : 0.044
  const point = (a: number, b: number, lift: number): Point => {
    const x = a * width
    const y = top + (b - 1) * radius + arch * a * a + (lady ? 0.024 * a : 0)
    return [x, y, depth(x, y) + (lady ? 0.011 : 0.035) + lift]
  }
  m.surface((_u, v) => v > 0.8 && lady ? 0xe62349 : 0x521426, 32, 10, (u, v) => {
    const r = v > 0.8 ? 1 + 0.11 * (v - 0.9) : 1.2 * v
    const lip = 0.009 * Math.sin(pi * v) + (lady && v > 0.8 ? 0.011 : 0)
    return point(Math.sin(u * TAU) * r, Math.cos(u * TAU) * r, v === 1 ? -0.039 : lip)
  })
  m.surface(0xff6078, 26, 6, (u, v) =>
    point(0.555 * v * Math.sin(u * TAU), -0.535 + 0.287 * v * Math.cos(u * TAU), 0.011))
  m.surface(0xfff9e5, 32, 8, (u, v) => {
    const x = 0.806 * v * Math.sin(u * TAU)
    const y = 0.574 + 0.263 * v * Math.cos(u * TAU)
    return point(x, y, 0.014)
  })
}

// A raised forelock, short tapered sides and a terrycloth sweatband.
function quiff(m: Sculpt) {
  m.surface((_u, v) => v < 0.26 ? brown : 0x66312e, 52, 22, (u, v) => {
    const a = u * TAU
    const y = -0.04 + 0.47 * Math.cos(a)
    const angle = Math.asin(y) * (1 - v) + 1.57 * v
    const r = Math.cos(angle)
    return [0.455 * r * Math.sin(a), 0.449 * Math.sin(angle), 0.441 * r * Math.cos(a) - 0.024]
  })
  for (let i = 0; i < 4; i++) {
    const x = -0.279 + 0.135 * i
    const offset = 0.066 * (1.6 - i) ** 2
    const points: Point[] = [[x, 0.23, 0.098], [x + 0.01, 0.359 - 0.48 * offset, 0.218 - offset],
      [x + 0.079, 0.453 - 0.34 * offset, 0.137 - offset], [x + 0.236, 0.435 - offset, 0.055 - offset]]
    m.sweep(i === 2 ? 0x853c29 : chestnut, points, t => Math.sin(pi * t) ** 0.67 * (0.186 - 0.169 * t), 16, 14)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.128
    const length = Math.sqrt(1 - (x / 0.453) ** 2)
    const lock: Point[] = []
    for (let j = 0; j <= 6; j++) {
      const a = 0.56 + j * 0.192
      lock.push([x - 0.032 * Math.sin(a * 2), length * 0.442 * Math.sin(a), -0.018 - length * 0.431 * Math.cos(a)])
    }
    m.sweep(i % 2 ? 0x6f3028 : chestnut, lock, t => 0.018 * Math.sin(pi * t), 14, 8)
  }
  const levels = [0, 0.03, 0.12, 0.24, 0.256, 0.349, 0.375, 0.688, 0.71, 0.8, 0.821, 0.942, 0.985, 1]
  m.surface((_u, v) => {
    const h = levels[Math.round(v * (levels.length - 1))]!
    return (h > 0.25 && h < 0.36) || (h > 0.7 && h < 0.81) ? ivory : blue
  }, 56, levels.length - 1, (u, v) => {
    const a = u * TAU
    const h = levels[Math.round(v * (levels.length - 1))]!
    const y = 0.087 + 0.091 * Math.cos(a) + 0.124 * h
    const r = Math.sqrt(1 - (y / 0.479) ** 2) + (v === 0 || v === 1 ? -0.141 : 0.019 * Math.sin(pi * h) ** 0.5)
    return [0.467 * Math.sin(a) * r, y, 0.459 * Math.cos(a) * r - 0.013]
  })
}

// The bob is a continuous swept shell. Vary its cut from nape to cheek,
// then layer individually tapered locks over the asymmetrical side part.
function bob(m: Sculpt) {
  const silhouette = (a: number, v: number, pad = 0): Point => {
    const c = Math.cos(a)
    const front = ease((c - 0.244) / 0.298)
    const low = (-0.281 - 0.11 * c + 0.013 * Math.sin(a * 9)) * (1 - front)
      + (0.334 + 0.019 * Math.sin(a)) * front
    const under = Math.max(0, 1 - 8 * v)
    const t = Math.max(0, (v - 0.125) / 0.875)
    const y = low + (0.493 - low) * Math.sin(t * pi / 2) + 0.097 * under
    const r = Math.sqrt(1 - clamp((y - 0.057) / 0.436) ** 2) * (1 - 0.49 * under ** 2)
      * (1 - 0.036 * Math.cos(13 * a + 6 * v) - 0.078 * Math.max(-y, 0) * 3) + pad
    return [0.49 * Math.sin(a) * r + 0.058 * t ** 2, y, 0.483 * r * c - 0.043]
  }
  m.surface((_u, v) => v < 0.12 ? 0xb55525 : v < 0.17 ? honey : v < 0.228 ? 0xfaab39 : v < 0.31 ? 0xffbc48 : butter,
    78, 26, (u, v) => silhouette(u * TAU, v))
  for (let i = 4; i < 11; i++) {
    const lock: Point[] = []
    for (let j = 0; j <= 10; j++) {
      const v = 0.142 + j * 0.072
      const a = ((i + 0.5) * TAU - 6 * v) / 13
      lock.push(silhouette(a, v, -0.008))
    }
    m.sweep(i % 2 ? 0xffdc6d : 0xffb13e, lock, t => 0.013 * Math.sin(pi * t) ** 0.69, 18, 8)
  }
  for (const s of sides) {
    m.sweep(0xffbb40, [[s * 0.2, 0.383, 0.044], [s * 0.384, 0.238, 0.123],
      [s * 0.415, 0.02, 0.149], [s * 0.392, -0.17, 0.068], [s * 0.313, -0.357, 0.053]],
    t => (0.145 - 0.077 * t) * Math.sin(pi * t) ** 0.68, 18, 14)
  }
  m.sweep(butter, [[0.17, 0.329, 0.098], [0.277, 0.348, 0.193], [0.371, 0.239, 0.203],
    [0.442, 0.145, 0.167]], t => 0.115 * Math.sin(pi * t) ** 0.66, 16, 16)
  for (let i = 0; i < 3; i++) {
    const d = 0.069 * i
    const arc: Point[] = [[0.212, 0.32 + 0.28 * d, 0.122 - d], [0.099, 0.356 + 0.5 * d, 0.277 - d],
      [-0.079, 0.329 + 0.61 * d, 0.327 - d], [-0.305, 0.234 + 0.7 * d, 0.246 - d],
      [-0.444, 0.104, 0.131 - d]]
    m.sweep(i === 0 ? 0xffd567 : butter, arc, t => 0.111 * Math.sin(pi * t) ** 0.58 * (1.42 - 0.89 * t), 21, 16)
  }
  m.sweep(0xffec9b, [[0.159, 0.366, 0.307], [0.046, 0.413, 0.38], [-0.112, 0.363, 0.426],
    [-0.292, 0.266, 0.333]], 0.012, 20, 8)
}

function water(m: Sculpt) {
  m.form(0x3edbef, [0, 0, 0], [0.039, 0.069, 0.034], 16,
    (x, y, z) => [x * (1 - 0.54 * y), y + 0.38 * Math.max(0, y) ** 3, z * (1 - 0.54 * y)])
  m.form(0xd5ffff, [-0.017, -0.009, 0.03], [0.01, 0.021, 0.008], 10)
  m.form(0xd5ffff, [0.012, -0.038, 0.033], [0.006, 0.006, 0.005], 8)
}

export function features(parent: Group, lady: boolean) {
  const id = lady ? 'karen ' : 'guy '
  part(parent, id + 'face', m => complexion(m, lady))
  const hair = part(parent, id + 'hair', lady ? bob : quiff)
  const grin = part(parent, id + 'grin', m => smile(m, lady, false), false, m => smile(m, lady, true))
  const shapes = grin.geometry.morphAttributes
  if (shapes.position!.length === 1) {
    const m = new Sculpt()
    smile(m, lady, false, true)
    const g = m.finish()
    shapes.position!.push(g.getAttribute('position'))
    shapes.normal!.push(g.getAttribute('normal'))
    grin.updateMorphTargets()
  }
  const gaze = part(parent, id + 'eyes', m => eyes(m, lady), true)
  const blink = part(parent, 'human squint', m => {
    for (const s of sides) m.sweep(ink, [[s * 0.079, 0.002, 0.397], [s * 0.152, 0.047, 0.38],
      [s * 0.222, 0.002, 0.345]], 0.017)
  })
  const dazed = part(parent, 'human dazed', m => {
    for (const s of sides) for (const d of sides) {
      m.sweep(ink, [[s * 0.096, 0.018 + d * 0.064, 0.39], [s * 0.153, 0.018, 0.377],
        [s * 0.212, 0.018 - d * 0.064, 0.342]], 0.018)
    }
  })
  const brows = sides.map(s => {
    const brow = part(parent, id + 'brow', m => {
      m.sweep(lady ? 0x894021 : brown, [[-0.089, -0.008, 0.032], [0, 0.013, 0], [0.093, -0.009, -0.063]],
        t => (lady ? 0.017 : 0.028) * Math.sin(pi * t) ** 0.43 * (1.42 - 0.84 * t))
    })
    brow.scale.x = s
    return { s, brow }
  })
  if (lady) part(parent, 'cat eyes', glasses, true)
  const drops = lady ? [] : [0, 1, 2, 3].map(i => {
    const bead = part(parent, 'perspiration', water, true)
    bead.castShadow = false
    return { bead, s: i % 2 ? -1 : 1, rear: i > 1, phase: i * 0.39 }
  })
  return { hair, grin, gaze, blink, dazed, brows, drops }
}
