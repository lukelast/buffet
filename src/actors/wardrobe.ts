import type { Group } from 'three'
import { blue, gold, ivory, navy, skin } from './humanFace'
import { ease, part, sides, TAU, Sculpt, type Point } from './model'

const coral = 0xf64327
const teal = 0x04a7a8
const berry = 0xc11257
const leather = 0x441f36
const denim = 0x315488

function outline(a: number, y: number, offset = 0): Point {
  const r = Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.124 * y) + offset
  return [Math.sin(a) * r, y, Math.cos(a) * r - 0.093 * y + 0.09 * Math.max(0, y) ** 4]
}

function badge(m: Sculpt, y: number, front: boolean) {
  // A stitched lightning bolt on a round patch, projected onto the jersey.
  const angle = front ? 0.484 : Math.PI
  const size = front ? 0.141 : 0.297
  const project = (x: number, h: number, pad: number) => {
    const row = y + h * size * 0.735
    const stretch = Math.sqrt((1 - y * y) / (1 - row * row))
    return outline(angle + x * size * stretch, row, pad)
  }
  m.surface((_u, v) => v < 0.68 ? blue : v < 0.9 ? ivory : navy, 32, 9, (u, v) => {
    const r = [0, 0.26, 0.48, 0.67, 0.795, 0.811, 0.826, 0.975, 0.986, 1][Math.round(9 * v)]!
    return project(Math.sin(u * TAU) * r, Math.cos(u * TAU) * r, 0.071 + 0.009 * (1 - v))
  })
  const bolt = [[-0.13, 0.76], [0.436, 0.76], [0.104, 0.138], [0.492, 0.138], [-0.303, -0.803],
    [-0.099, -0.138], [-0.497, -0.138]] as const
  m.surface(gold, bolt.length, 2, (u, v) => {
    const [x, h] = bolt[Math.round(u * bolt.length)]!
    return project(v * x, v * h, 0.104)
  })
}

function fabric(m: Sculpt, lady: boolean, lift: number) {
  const stripe = lady ? 0x037476 : navy
  const color = lady ? teal : coral
  const rows = [0, 0.01, 0.036, 0.054, 0.058, 0.086, 0.091, 0.116, 0.142,
    0.2, 0.26, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.86, 0.92, 0.963, 0.98, 1]
  m.surface((_u, v) => {
    const row = Math.round(v * (rows.length - 1))
    if (row < 2 || row > rows.length - 4) return stripe
    if (row === 4 || row === 5) return lady ? color : ivory
    return color
  }, 64, rows.length - 1, (u, v) => {
    const a = u * TAU
    const c = Math.cos(a)
    const row = Math.round(v * (rows.length - 1))
    const t = rows[row]!
    const hem = lady ? -0.324 : -0.478 + lift * (0.872 + 0.134 * c + 0.023 * Math.cos(4 * a))
    const y = hem + t * (0.997 - hem)
    const fold = 0.007 * Math.sin(7 * a + y) + 0.004 * Math.sin(11 * a - y)
    const offset = row === 0 ? -0.046 : 0.032 + fold + (row < 8 ? 0.019 : 0)
    return outline(a, y, offset)
  })
  if (lady) {
    // Necklace follows the blouse so the pearls stay tangent as it expands.
    m.surface(gold, 64, 6, (u, v) => {
      const a = u * TAU
      const y = 0.712 - 0.206 * Math.cos(a) - 0.014 * Math.sin(v * TAU)
      return outline(a, y, 0.056 + 0.014 * Math.cos(v * TAU))
    })
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * TAU
      const y = 0.712 - 0.206 * Math.cos(a)
      m.form(ivory, outline(a, y, 0.063), [0.063, 0.053, 0.063], 10)
    }
    const pendant = outline(0, 0.381, 0.078)
    m.form(gold, pendant, [0.106, 0.117, 0.045], 14)
    m.form(berry, [0, 0.389, pendant[2] + 0.028], [0.08, 0.09, 0.031], 14)
    m.form(ivory, [-0.023, 0.414, pendant[2] + 0.058], [0.019, 0.022, 0.013], 8)
  } else {
    badge(m, 0.31 + 0.306 * lift, false)
    badge(m, 0.208 + 0.441 * lift, true)
  }
}

function torso(m: Sculpt, lady: boolean) {
  const waist = lady ? -0.265 : -0.491
  if (lady) {
    // Silk bow at the back of the waistband.
    const tie = outline(Math.PI, waist - 0.038, 0.081)
    for (const s of sides) {
      m.form(0xe42261, [s * 0.168, tie[1], tie[2]], [0.177, 0.119, 0.053], 16,
        (x, y, z) => [x, y * (1 + 0.453 * s * x) + 0.19 * s * x, z - 0.916 * y + 0.584 * s * x])
      m.form(berry, [s * 0.146, tie[1] - 0.122, tie[2] + 0.109], [0.089, 0.151, 0.049], 14,
        (x, y, z) => [x - 0.815 * y * s, y, z - 1.81 * y])
    }
    m.form(gold, [0, tie[1], tie[2] - 0.049], [0.092, 0.096, 0.049], 16)
    m.form(berry, [0, tie[1], tie[2] - 0.078], [0.064, 0.068, 0.03], 14)
  } else {
    m.surface(skin(false), 64, 28, (u, v) => outline(u * TAU, -0.62 + 1.33 * v))
    m.surface((_u, v) => v < 0.72 ? 0x9d4433 : 0xdc7244, 22, 6, (u, v) => {
      const y = -0.121 + Math.cos(u * TAU) * v * 0.044
      return outline(Math.sin(u * TAU) * v * 0.038, y, 0.004 + 0.009 * v)
    })
  }
  // Deep denim shorts or a gathered red skirt with a narrow leather belt.
  m.surface((_u, v) => v > 0.64 ? leather : lady ? berry : denim, 56, 20, (u, v) => {
    const row = Math.round(v * 20)
    const a = u * TAU
    const y = row < 13 ? -0.99999 + (waist + 0.864) * (row / 12) ** 1.54 :
      waist + [-0.132, -0.124, -0.11, -0.067, -0.024, -0.009, 0, 0.019][row - 13]!
    const r = row === 20 ? -0.045 : row >= 13 ? 0.071 : 0.039 * Math.min(1, row * 0.25)
    return outline(a, y, r)
  })
  m.form(gold, outline(0, waist - 0.066, 0.074), [0.145, 0.097, 0.039], 18,
    (x, y, z) => [x, y, z + 1.1 * y])
  m.form(lady ? berry : leather, outline(0, waist - 0.066, 0.11), [0.086, 0.055, 0.023], 14,
    (x, y, z) => [x, y, z + 1.2 * y])
  if (!lady) {
    for (const s of sides) for (const a of [0.53, 1.44, 2.55]) {
      m.sweep(denim, [outline(s * a, waist - 0.177, 0.037), outline(s * a, waist - 0.073, 0.089),
        outline(s * a, waist + 0.009, 0.054)], 0.05, 8, 8)
    }
  }
}

export function outfit(parent: Group, lady: boolean) {
  const key = lady ? 'karen' : 'guy'
  part(parent, key + ' waist', m => torso(m, lady))
  const shirt = part(parent, key + ' shirt', m => fabric(m, lady, 0))
  if (lady) return () => {}
  // Three intermediate arcs keep the moving hem snug around the sphere.
  // Geometry is shared by the gameplay and portrait rigs.
  const shapes = shirt.geometry.morphAttributes
  if (!shapes.position) {
    shapes.position = []
    shapes.normal = []
    for (const lift of [0.25, 0.5, 0.75, 1]) {
      const m = new Sculpt()
      fabric(m, false, lift)
      const g = m.finish()
      shapes.position.push(g.getAttribute('position'))
      shapes.normal.push(g.getAttribute('normal'))
    }
    shirt.updateMorphTargets()
  }
  return (f: number) => {
    const frame = 4 * ease((f - 0.242) / 0.758)
    const weights = shirt.morphTargetInfluences!
    for (let i = 0; i < 4; i++) weights[i] = Math.max(0, 1 - Math.abs(frame - i - 1))
  }
}

export function sleeve(m: Sculpt, lady: boolean, bent: boolean) {
  const bend = (x: number, y: number, z: number, h: number): Point => {
    const curve = h <= 0 || h >= 1 ? 0 : Math.sin(Math.PI * h)
    return [0.116 * x + (bent ? 0.205 * curve : 0), -h + y, 0.116 * z - 0.036 * curve]
  }
  m.form(skin(lady), [0, 0, 0], [1, 1, 1], 16, (x, y, z) => bend(x * 0.833, 0, z * 0.833, 0.625 - 0.47 * y))
  m.surface((_u, v) => v < 0.21 ? (lady ? 0x05757c : blue) : v < 0.274 ? ivory : lady ? teal : coral,
    20, 16, (u, v) => {
      const a = u * TAU
      const r = v < 0.05 ? 0.666 : v < 0.55 ? 1.133 : Math.cos((v - 0.55) / 0.45 * Math.PI / 2) * 1.137
      return bend(r * Math.sin(a), 0, r * Math.cos(a), 0.489 - 0.683 * v)
    })
  m.surface((_u, v) => lady ? gold : v > 0.4 && v < 0.65 ? ivory : blue, 16, 10, (u, v) => {
    const a = u * TAU
    const r = 0.929 - 0.29 * (2 * v - 1) ** 6
    return bend(r * Math.sin(a), 0, r * Math.cos(a), 0.914 - (lady ? 0.12 : 0.207) * v)
  })
}

export function hand(m: Sculpt, lady: boolean, pointing = false) {
  const tone = skin(lady)
  m.form(tone, [0, 0, 0], [0.106, 0.113, 0.087], 16)
  for (const i of [-1, 0, 1]) {
    const tip = pointing && (i === -1 || !lady)
    const h = tip ? (lady ? 0.119 : 0.094) : 0.066
    const y = (tip ? 0.127 : 0.067) - Math.abs(i) * 0.012
    const x = i * (tip && !lady ? 0.076 : 0.058)
    m.form(tone, [x, y, 0.019], [0.043, h, tip ? 0.045 : 0.062], 14,
      (x, y, z) => [x + (tip && !lady ? 0.384 * i * y : 0), y, z])
    if (lady) m.form(berry, [x, y + h * 0.511, tip ? -0.018 : -0.031], [0.023, 0.024, 0.01], 10)
  }
  m.form(tone, [pointing && !lady ? -0.107 : -0.086, 0.003, 0.053], [0.048, 0.066, 0.053], 14,
    (x, y, z) => [x - (pointing && !lady ? 0.79 : 0.341) * y, y, z])
}

export function leg(m: Sculpt, lady: boolean) {
  m.form(lady ? skin(true) : denim, [0, -0.462, 0], [0.11, 0.598, 0.104], 18,
    (x, y, z) => [x * (1 + 0.135 * y), y, z + 0.17 * (1 - y * y)])
}

export function shoe(m: Sculpt, lady: boolean) {
  m.form(lady ? leather : ivory, [0, 0.05, 0.056], [0.151, 0.049, 0.209], 18)
  m.form(lady ? berry : blue, [0, 0.1, 0.046], [0.144, 0.096, 0.205], 18,
    (x, y, z) => [x, y * (1 - 0.244 * z), z])
  if (lady) {
    for (const s of sides) m.form(berry, [s * 0.047, 0.169, 0.161], [0.052, 0.029, 0.034], 12)
    m.form(gold, [0, 0.17, 0.171], [0.028, 0.026, 0.023], 10)
  } else {
    for (let i = 0; i < 2; i++) {
      const y = 0.172 - 0.018 * i
      const z = 0.092 + 0.048 * i
      m.sweep(ivory, [[-0.087, y, z], [0, y + 0.019, z + 0.01], [0.087, y, z]], 0.012, 9, 6)
    }
    m.form(coral, [0, 0.124, -0.128], [0.086, 0.034, 0.033], 12)
  }
}
