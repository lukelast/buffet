import { bitePose } from './bite'
import { Group, Object3D, Vector3 } from 'three'
import { clamp, ease, part, pivot, pulse, sides, TAU, type Point, type Sculpt } from './model'

export type HeroPose = {
  time: number
  dt: number
  fullness: number
  speed: number
  dash: number
  /** -1 when idle, 0 to 1 through the bite. The food reaches the mouth at 0.46. */
  bite: number
  oomph?: number
  side?: number
  sick: number
  hurt: number
  celebrate: number
  title: boolean
  wash?: number
}

const fur = 0x898083
const silver = 0xa79d9a
const charcoal = 0x393240
const shade = 0x554e5d
const ink = 0x211c2b
const milk = 0xffefd4
const poppy = 0xf52c34
const berry = 0xb71732
const pink = 0xf79382

const longitude = (u: number) => u * TAU - 0.46 * Math.sin(u * TAU)
const maskDepth = (x: number, y: number) => 0.409 *
  Math.sqrt(Math.max(0, 1 - (y / 0.401) ** 2 - (x / (0.535 * (1 - 0.2 * y / 0.401))) ** 2))

function ear(model: Sculpt) {
  // One continuous shell from the peach centre over the rim to the back.
  const radius = [0.001, 0.22, 0.42, 0.57, 0.59, 0.67, 0.79, 0.814, 0.878, 0.953, 1, 0.946, 0.814, 0.792, 0.58, 0.32, 0.001]
  const depth = [0.637, 0.663, 0.716, 0.765, 0.81, 0.867, 0.889, 0.88, 0.811, 0.59, 0, -0.364, -0.63, -0.654, -0.86, -0.956, -1]
  model.surface((_u, v) => v <= 0.19 ? pink : v < 0.41 ? charcoal : v < 0.77 ? silver : charcoal, 32, 16, (u, v) => {
    const i = Math.round(v * 16)
    const x = Math.sin(u * TAU) * radius[i]!
    const y = Math.cos(u * TAU) * radius[i]!
    return [
      0.169 * (x * (1 - 0.29 * y) + y * 0.32),
      0.147 + y * 0.211,
      0.133 * (depth[i]! * (1 - 0.14 * y) - x * 0.19),
    ]
  }, 0.01)
}

// Place the markings directly on the sculpt. The vertical rings trace out
// the two edges of the mask, so its profile follows the cheeks at any angle.
function head(model: Sculpt) {
  const bands = [0, 4, 5, 11, 12, 22, 23, 27, 28, 38]
  model.surface((u, v) => {
    const row = Math.round(v * 38)
    const angle = Math.acos(Math.cos(longitude(u)))
    if (angle < 1.42 && row >= 12 && row <= 22) return charcoal
    if (angle < 1.68 && row >= 5 && row <= 27) return milk
    if (angle < 0.16 && row >= 28) return shade
    if (angle > 2.974 && row >= 21) return shade
    return fur
  }, 72, 38, (u, v) => {
    const a = longitude(u)
    const angle = Math.acos(Math.cos(a))
    const end = ease((angle - 0.89) / 0.54)
    const cap = ease((angle - 1.05) / 0.63)
    const low = (-0.25 - 0.2 * pulse(angle, 0, 0.47, 1.28)) * (1 - end) - 0.11 * end
    const high = (0.2 + 0.23 * pulse(angle, 0.05, 0.48, 1.12)) * (1 - end) - 0.1 * end
    const hem = low * cap - (1 - cap) * (0.559 + 0.326 * (1 - ease((angle - 0.11) / 0.89)))
    const brow = high + (1 - cap) * 0.138
    const layers = [-1, hem - 0.007, hem, low - 0.009, low, high, high + 0.009, brow, brow + 0.009, 1]
    const row = Math.round(38 * v)
    const i = Math.max(1, bands.findIndex(band => row <= band))
    const blend = (row - bands[i - 1]!) / (bands[i]! - bands[i - 1]!)
    const frontY = layers[i - 1]! * (1 - blend) + layers[i]! * blend
    const rear = ease((angle - 1.66) / 0.62)
    const y = Math.max(-0.99999, Math.min(0.99999, frontY * (1 - rear) - Math.cos(v * Math.PI) * rear))
    const r = Math.sqrt(1 - y * y)
    // Narrow the rear stripe to a point below the tuft.
    const taper = 0.967 * ease((angle - 2.48) / 0.37) * ease((0.846 - v) / 0.29)
    const angle3D = a + (Math.PI - a) * taper
    return [0.535 * Math.sin(angle3D) * r * (1 - 0.2 * y), 0.401 * y, 0.409 * Math.cos(angle3D) * r]
  })

  model.form(milk, [0, -0.221, 0.301], [0.174, 0.116, 0.104], 22)
  for (const s of sides) {
    // Fanned cheek fur and a little curl at the base of each ear.
    for (let i = 0; i < 3; i++) {
      const x = 0.47 - 0.019 * i
      const y = -0.052 - 0.071 * i
      model.sweep(i === 0 ? fur : milk, [
        [s * (x - 0.14), y + 0.022, 0.048],
        [s * x, y, 0.069],
        [s * (x + 0.169 - i * 0.012), y + 0.094 - i * 0.034, 0.032],
      ], t => 0.118 * Math.sin(t * Math.PI) ** 0.78 * (1.36 - t), 12, 14)
    }
    model.sweep(silver, [[s * 0.19, 0.232, 0.108], [s * 0.303, 0.258, 0.121], [s * 0.386, 0.34, 0.13]],
      t => 0.072 * Math.sin(Math.PI * t) * (1.6 - t))

    // Muzzle, whisker freckles, blush.
    model.form(0xfff5df, [s * 0.081, -0.122, 0.386], [0.126, 0.081, 0.081], 22)
    for (const [x, y, z] of [[0.093, -0.125, 0.465], [0.134, -0.14, 0.457], [0.116, -0.16, 0.452]] as const) {
      model.form(0x92736b, [s * x, y, z], [0.008, 0.008, 0.006], 8)
    }
    model.surface(0xffaa93, 20, 4, (u, v) => {
      const x = s * 0.306 + Math.sin(u * TAU) * v * 0.061
      const y = -0.181 + Math.cos(u * TAU) * v * 0.026 + s * (x - s * 0.306) * 0.126
      return [x, y, maskDepth(x, y) + 0.008 - 0.006 * v * v]
    })
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.134 + i * 0.094
    model.sweep(i === 1 ? shade : fur, [[x - 0.033, 0.276, 0.033], [x, 0.383, 0.042],
      [x + 0.081, i === 1 ? 0.46 : 0.432, 0.031],
      [x + 0.141, i === 1 ? 0.502 : 0.455, -0.041 + 0.03 * i]],
    t => 0.091 * Math.sin(Math.PI * t) ** 0.87 * (1.3 - 0.87 * t), 15, 14)
  }
}

function eyes(model: Sculpt) {
  const radii = [0.001, 0.26, 0.5, 0.62, 0.634, 0.732, 0.782, 0.796, 0.914, 0.925, 0.982, 1]
  for (const s of sides) {
    const project = (u: number, r: number): Point => {
      const x = s * (0.174 + 0.014 * r ** 4) + 0.106 * Math.sin(u * TAU) * r
      const y = 0.009 * (1 - r ** 4) + 0.133 * Math.cos(u * TAU) * r
      return [x, y, maskDepth(x, y) + 0.003 + 0.066 * Math.sqrt(1 - r * r)]
    }
    model.surface((u, v) => {
      if (v < 0.32) return 0x170e20
      if (v < 0.6) return Math.cos(u * TAU) < -0.25 ? 0x904429 : 0x562831
      return v < 0.78 ? 0xfff6dd : ink
    }, 32, 11, (u, v) => project(u, radii[Math.round(11 * v)]!), 0)
    model.form(0xffffff, project(-0.109, 0.366), [0.024, 0.027, 0.016], 16)
    model.form(0xffebb8, project(0.374, 0.401), [0.011, 0.011, 0.008], 10)
  }
}

function gumline(model: Sculpt) {
  // A curved open smile whose vertical stretch follows the jaw.
  model.form(0x491a2a, [0, -0.037, -0.019], [0.143, 0.082, 0.058], 24,
    (x, y, z) => [x * (1 + 0.23 * y), y + 0.49 * x * x, z + 0.39 * y - 0.11 * x ** 2])
  model.form(0xfb6976, [0, -0.075, 0.019], [0.072, 0.03, 0.016], 16,
    (x, y, z) => [x, y + 0.17 * x * x, z + 0.61 * y])
  for (const s of sides) {
    model.form(0xfffbe8, [s * 0.084, -0.011, 0.033], [0.019, 0.028, 0.012], 12,
      (x, y, z) => [x * (1 + 0.3 * y), y, z])
  }
}

function outline(a: number, y: number, offset = 0): Point {
  const r = Math.sqrt(1 - y * y) * (1 - 0.148 * y) + offset
  return [Math.sin(a) * r, y, Math.cos(a) * r - 0.14 * y + 0.119 * Math.max(y, 0) ** 4]
}

function torso(model: Sculpt) {
  // Round tummy patch with a curved edge, even at maximum girth.
  model.surface((u, v) => {
    if (v >= 0.91) return berry // cloth lining behind the neck
    return Math.min(u, 1 - u) < 9.5 / 52 && v >= 0.125 && v <= 0.875 ? milk : fur
  }, 52, 32, (u, v) => {
    const y = v < 0.125 ? -0.99999 + 1.024 * v : v > 0.875 ? 0.762 + 1.9039 * (v - 0.875)
      : -0.055 - 0.817 * Math.cos(Math.PI * (v - 0.125) / 0.75)
    const band = Math.max(0.004, 0.996 * Math.sqrt(Math.max(0, 1 - ((y + 0.055) / 0.817) ** 2)))
    const i = Math.round(Math.min(u, 1 - u) * 52)
    const a = i <= 9 ? i / 9 * band : Math.PI - (26 - i) / 16 * (Math.PI - band - 0.014)
    return outline(u < 0.5 ? a : -a, y)
  })
}

function bandana(model: Sculpt) {
  // Draped red cloth with a hanging rounded point and gold piping.
  model.surface((_u, v) => (v < 0.12 || v > 0.88) ? berry : v < 0.21 ? 0xffbc53 : poppy,
    52, 18, (u, v) => {
      const a = u * TAU
      const c = Math.cos(a)
      const hem = 0.4 - 0.315 * Math.max(0, c) ** 8 - 0.042 * Math.max(0, -c)
      const top = 0.844 + 0.134 * ease(-c / 0.82)
      const y = hem + (top - hem) * v
      const pleat = 0.014 * Math.sin(7 * a + v * 3)
      const fold = 0.027 * Math.cos(5 * Math.PI * v + c)
      const r = v === 0 || v === 1 ? -0.035 : 0.095 + pleat + fold
      return outline(a, y, r)
    })
}

function tail(model: Sculpt, trailing = false) {
  const path: Point[] = trailing ? [
    [0, 0, 0], [-0.065, -0.018, -0.227], [-0.117, -0.051, -0.46],
    [-0.194, -0.052, -0.688], [-0.246, 0.01, -0.892], [-0.326, 0.113, -1.067],
  ] : [
    [0, 0, 0], [-0.065, -0.018, -0.227], [-0.191, 0.033, -0.44],
    [-0.351, 0.168, -0.558], [-0.538, 0.359, -0.572], [-0.712, 0.535, -0.51],
  ]
  model.sweep((_u, t) => Math.floor(t * 6.6) % 2 === 0 ? charcoal : silver, path,
    t => 0.225 * Math.sin(Math.PI * t) ** 0.46 * (0.75 + 0.45 * t), 48, 20)
}

function knot(model: Sculpt) {
  model.form(poppy, [0, 0, 0], [0.105, 0.093, 0.089])
  for (const s of sides) {
    model.form(s === 1 ? 0xfb4732 : 0xf62c3a, [s * 0.131, -0.086, -0.012], [0.137, 0.079, 0.049], 16,
      (x, y, z) => [x, y - s * (0.91 + s * 0.22) * x, z - 0.55 * x * x])
    model.form(0xffca58, [s * 0.21, -0.154, -0.062], [0.023, 0.019, 0.009], 10)
  }
  // Raised, bevelled star brooch, facing the chase camera.
  model.form(0xea8821, [0, 0, -0.079], [0.073, 0.073, 0.026], 12)
  model.surface((_u, v) => v < 0.39 ? 0xffeb88 : v < 0.79 ? 0xffb22d : 0xb9541b, 10, 4, (u, v) => {
    const r = (Math.round(u * 10) % 2 ? 0.058 : 0.113) * [0.001, 0.69, 0.91, 1, 0.93][v * 4]!
    const z = [-0.129, -0.12, -0.111, -0.096, -0.069][v * 4]!
    return [-r * Math.sin(u * TAU), r * Math.cos(u * TAU), z]
  })
}

function paw(model: Sculpt) {
  model.form(charcoal, [0, 0, 0], [0.116, 0.128, 0.105], 16)
  model.form(pink, [0, -0.006, 0.097], [0.055, 0.041, 0.01], 12)
  for (const i of [-1, 0, 1]) {
    model.form(charcoal, [i * 0.061, 0.064 - Math.abs(i) * 0.016, 0.022], [0.045, 0.075, 0.074], 12)
    model.form(pink, [i * 0.05, 0.075 - Math.abs(i) * 0.013, 0.093], [0.019, 0.021, 0.008], 10)
  }
  model.form(charcoal, [-0.094, 0.019, 0.012], [0.046, 0.058, 0.067], 12)
}

function arm(model: Sculpt, bent = false) {
  model.form((_u, v) => v < 0.38 ? charcoal : fur, [0, -0.5, 0], [0.109, 0.599, 0.114], 18,
    (x, y, z) => [x + (bent ? 1.94 * (1 - y * y) : 0), y, z - 0.37 * (1 - y * y)])
}

function foot(model: Sculpt) {
  model.form(shade, [0, 0.206, -0.025], [0.123, 0.202, 0.113], 16)
  model.form(charcoal, [0, 0.097, 0.046], [0.14, 0.1, 0.188], 18)
  for (const i of [-1, 0, 1]) {
    model.form(charcoal, [i * 0.066, 0.078, 0.161], [0.063, 0.069, 0.086 - Math.abs(i) * 0.015], 12)
  }
}

function dazed(model: Sculpt) {
  for (const s of sides) {
    for (const stroke of sides) {
      const path: Point[] = []
      for (const t of [-1, 0, 1]) {
        const x = s * 0.184 + t * 0.066
        const y = t * 0.077 * stroke
        path.push([x, y, maskDepth(x, y) + 0.013])
      }
      model.sweep(milk, path, 0.019, 8, 8)
    }
  }
}

const down = new Vector3(0, -1, 0)
const limb = new Vector3()

export class Raccoon {
  readonly root = new Group()
  readonly mouth = new Object3D()
  private readonly spine = pivot(this.root)
  /** Place a dish here for the title pose, with the bottom resting at y=0. */
  readonly serving = pivot(this.spine)
  private readonly head = pivot(this.spine)
  private readonly muzzle = part(this.head, 'grin', gumline)
  private readonly eyes = part(this.head, 'bandit eyes', eyes, true)
  private readonly dazed = part(this.head, 'bandit dazed', dazed)
  private readonly closed = part(this.head, 'squint', model => {
    for (const s of sides) {
      model.sweep(ink, [[s * 0.105, -0.012, 0.409], [s * 0.179, 0.036, 0.396],
        [s * 0.265, -0.009, 0.361]], 0.021)
    }
  })
  private readonly belly = part(this.spine, 'belly', torso)
  private readonly collar = part(this.spine, 'bandana', bandana)
  private readonly knot = part(this.spine, 'knot', knot)
  private readonly tail = part(this.spine, 'ringtail', tail, false, model => tail(model, true))
  private readonly limbs = sides.map(s => ({
    s,
    ear: part(this.head, 'ear', ear),
    eyebrow: part(this.head, 'eyebrow', model => {
      model.sweep(milk, [[-0.085, -0.006, 0.028], [0.004, 0.019, 0], [0.087, -0.01, -0.046]], 0.023)
    }),
    arm: part(this.spine, 'arm', arm, false, model => arm(model, true)),
    paw: part(this.spine, 'paw', paw),
    foot: part(this.root, 'foot', foot),
  }))
  private phase = 0

  constructor() {
    part(this.head, 'raccoon', head)
    part(this.head, 'button nose', model => {
      model.form(ink, [0, -0.081, 0.46], [0.094, 0.061, 0.061], 20,
        (x, y, z) => [x * (1 + y * 0.26), y, z])
      model.form(0x877385, [-0.028, -0.052, 0.509], [0.025, 0.009, 0.008], 10)
    }, true)
    this.head.add(this.mouth)
    this.update({ time: 0, dt: 0, fullness: 0.24, speed: 0, dash: 0, bite: -1,
      sick: 0, hurt: 0, celebrate: 0, title: false })
  }

  update(pose: HeroPose) {
    const { time, dt, speed, dash, bite, sick, hurt, title, celebrate } = pose
    const f = clamp(pose.fullness)
    // Match peak backwards foot speed to the runner's movement through the room.
    this.phase += dt * speed * (17.9 - 2.74 * f + dash * 7)
    const step = Math.sin(this.phase) * speed
    const lift = Math.sin(this.phase + Math.PI / 2) * speed
    const breath = Math.sin(time * 3.68)
    const { oomph = 0, side = 1 } = pose
    const { draw, open, chomp: munch, gulp, chew, scoop: snack, delight, fling, wobble } = bitePose(bite, oomph)
    const lookUp = ease(bite / 0.151) * ease((1 - bite) / 0.204)
    const hungry = (1 - ease(f / 0.13)) * (1 - clamp(lookUp + sick + hurt + dash))
    const reach = clamp(snack + celebrate + 0.83 * hurt + 0.16 * gulp)
    // Sweep the hands out around the growing belly, then in to the mouth.
    const scoop = 4 * snack * (1 - snack)
    const joy = celebrate * (0.5 + 0.5 * Math.sin(time * 12))
    const lurch = sick * (0.5 + 0.5 * Math.sin(time * 16))
    const bounce = 0.06 * step ** 2 + 0.013 * breath + joy * 0.15 - draw * 0.079 - munch * 0.071 + chew * 0.056 - 0.063 * lurch
    const squish = 1 + 0.084 * munch + 0.027 * Math.abs(lift) - 0.014 * Math.abs(step) - 0.058 * gulp
    const girth = (0.247 + 0.794 * f) * (1 + 0.19 * gulp - 0.08 * wobble + 0.019 * breath)
    const height = 0.435 + 0.321 * f
    const center = 0.22 + height
    const chin = 1.182 + 0.625 * f
    const headSize = 0.969 + 0.102 * f

    this.spine.position.set(0.033 * step, bounce, 0)
    this.spine.rotation.set(0.095 * speed + 0.15 * dash + 0.069 * sick + 0.167 * lurch - 0.175 * hurt + 0.11 * hungry - 0.08 * open + 0.09 * munch,
      -0.086 * step + (title ? 0.08 * Math.sin(2 * time) : 0),
      0.041 * step + side * (draw * 0.13 - munch * 0.072) + 0.09 * sick * Math.sin(time * 9) + (0.12 * hurt + 0.034 * hungry) * Math.sin(time * 19))
    this.spine.scale.set(squish, 1 / squish, squish)
    this.belly.position.set(0, center, 0)
    this.belly.scale.set(girth, height * (1 + 0.12 * wobble), girth * 0.983)
    this.head.position.set(0, chin + 0.052 * open, 0.052 + 0.068 * munch + 0.248 * f ** 1.6)
    this.head.scale.set(headSize * (1 + 0.20 * munch + 0.13 * chew + 0.045 * gulp), headSize * (1 + 0.142 * open - 0.067 * munch), headSize)
    this.head.rotation.set(-0.046 - 0.279 * lookUp - 0.184 * open + 0.126 * munch - 0.089 * gulp - 0.071 * speed -
      0.065 * sick - 0.176 * celebrate + (title ? -0.06 + breath * 0.03 : 0),
      side * (0.19 * open - 0.12 * gulp) + 0.068 * step - 0.042 * sick * Math.sin(time * 28) + (title ? 0.103 : 0),
      -0.047 * step + 0.068 * Math.sin(2 * time) + (title ? -0.102 : 0))

    this.muzzle.position.set(0, -0.183, 0.393)
    this.muzzle.scale.set(1 + 0.49 * open + 0.17 * munch - 0.38 * sick - 0.26 * hurt - 0.47 * hungry,
      0.72 + 1.4 * open - 0.59 * munch - 0.34 * chew + 0.82 * fling + 0.38 * celebrate +
      0.54 * lurch - 0.24 * hungry + (title ? 0.58 : 0), 1)
    this.mouth.position.set(0, -0.207 - 0.038 * open, 0.477)
    const blink = Math.max(pulse((time + 0.32) % 3.18, 0.9, 0.969, 1.06), delight)
    this.dazed.visible = sick > 0.14 || hurt > 0.112
    this.eyes.scale.y = 1 - 0.66 * blink - 0.155 * hungry
    this.eyes.visible = blink < 0.397 && !this.dazed.visible
    this.closed.visible = !this.eyes.visible && !this.dazed.visible

    const neckY = center + 0.52 * height
    this.collar.position.copy(this.belly.position)
    this.collar.scale.copy(this.belly.scale)
    this.knot.position.set(0, neckY, -girth * 0.992)
    this.knot.scale.setScalar(0.97 + 0.38 * f)
    this.knot.rotation.x = 0.47 + 0.42 * speed + 0.13 * Math.sin(time * 5)
    this.knot.rotation.z = 0.095 * breath + step * 0.13
    this.tail.position.set(0, center - 0.146, -girth * 0.734)
    this.tail.rotation.set(-0.025 + 0.132 * Math.sin(time * 3.12) + 0.114 * step + 0.18 * speed,
      0.212 + 0.487 * Math.sin(time * 2.7) + 0.248 * step, 0.04 * breath)
    this.tail.scale.setScalar(0.961 + 0.34 * f)
    this.tail.morphTargetInfluences![0] = clamp(0.239 + speed * 0.355 + dash * 0.43 +
      0.183 * Math.sin(time * 2.7 - 1.2) + 0.151 * lift)

    this.serving.visible = title
    for (const { s, foot, eyebrow, arm, paw, ear } of this.limbs) {
      const twitch = pulse((time + s * 0.41 + 1.25) % 4.27, 0, 0.09, 0.193)
      ear.position.set(s * 0.347, 0.194, -0.014)
      ear.scale.x = s
      ear.rotation.set(-0.351 * speed - 0.32 * gulp + 0.24 * munch - 0.24 * hungry, 0.062 * breath,
        -s * (0.217 * twitch + 0.063 * lift + 0.321 * sick + 0.294 * dash + 0.18 * open + 0.155 * hurt + 0.52 * hungry))
      eyebrow.position.set(s * 0.204, 0.169 + open * 0.023 + (title ? s * 0.02 : 0), 0.321)
      eyebrow.scale.x = s
      eyebrow.rotation.z = s * (0.126 - hurt * 0.37 + open * 0.23 - 0.66 * hungry)

      const heel = Math.max(0, s * lift)
      foot.position.set(s * (0.144 + 0.238 * f), 0.171 * heel + 0.056 * step ** 2 + 0.125 * joy, 0.343 * step * s)
      foot.rotation.set(0.282 * heel - 0.33 * step * s, s * 0.15, 0)
      foot.scale.setScalar(0.941 + 0.226 * f)
      foot.scale.y += 0.166 * speed

      const shoulder = girth * 0.9
      arm.position.set(s * shoulder, neckY - 0.087, 0)
      paw.position.set(
        s * ((girth + 0.092 + speed * 0.041) * (1 - reach) + (0.236 + 0.18 * f + 0.162 * open) * snack +
          (0.71 + 0.37 * f) * (reach - snack) + (0.091 + f * 0.173) * scoop),
        (neckY - 0.385 + 0.077 * step * step) * (1 - reach) + (chin - 0.204 + open * 0.06) * snack +
          (chin + 0.068 + 0.075 * joy) * (reach - snack) - 0.108 * scoop,
        (0.055 - 0.312 * step * s - 0.313 * dash) * (1 - reach) + (0.53 + 0.43 * f) * snack +
          0.16 * (reach - snack) + 0.104 * scoop)
      paw.position.lerp(limb.set(s * (0.73 + 0.53 * f), chin + 0.17 * s * side, 0.26), fling)
      paw.scale.setScalar((0.937 + 0.262 * f) * (1 + 0.14 * fling))
      paw.scale.x *= s
      paw.rotation.set(-0.31 + 0.23 * step * s, -s * (1.38 - 1.31 * reach + 1.24 * snack), -s * reach * 0.27)
      paw.rotation.z -= s * fling * 0.69
      if (hungry > 0) {
        paw.position.lerp(limb.set(s * 0.104, center - 0.061 + 0.025 * s * breath, girth + 0.036), hungry)
        paw.rotation.y -= s * 1.47 * hungry
      }
      if (pose.wash) {
        const scrub = Math.sin(time * 24)
        paw.position.lerp(limb.set(s * 0.083, 1.31 + s * scrub * 0.048,
          girth + 0.32 + s * Math.cos(time * 24) * 0.063), pose.wash)
        paw.rotation.y -= s * pose.wash * 1.4
      }
      if (title) {
        if (s < 0) {
          paw.position.set(-0.607 - 0.16 * f, chin - 0.305 + breath * 0.022, 0.545 + 0.33 * f)
          paw.rotation.set(-1.38, 0.03, -2.18)
          this.serving.position.copy(paw.position)
          this.serving.position.y += 0.06
          this.serving.rotation.set(0.043, 0.35, 0.036 * breath)
        } else {
          paw.position.set(0.737 + 0.12 * f, chin - 0.13 + Math.sin(time * 4) * 0.051, 0.375)
          paw.rotation.set(-0.036, -0.38, -0.13 + 0.39 * Math.sin(time * 6))
          paw.scale.multiplyScalar(1.24)
        }
      }
      limb.subVectors(paw.position, arm.position)
      arm.scale.set(s * (1 + 0.2 * f), limb.length(), 1 + 0.2 * f)
      arm.quaternion.setFromUnitVectors(down, limb.normalize())
      arm.morphTargetInfluences![0] = clamp(snack * (0.32 + 0.68 * f) + 0.57 * hungry + (pose.wash ?? 0) * 0.91)
    }
  }
}
