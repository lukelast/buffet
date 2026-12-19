import { Group } from 'three'
import { clamp, ease, part, pivot, pulse, sides, TAU, type Point, type Sculpt } from './model'

const skin = 0xffad79
const flush = 0xef7352
const hair = 0x462334
const white = 0xfffbef
const trim = 0x17344c
const black = 0x241d2c
const red = 0xf43744

function face(model: Sculpt) {
  model.form(skin, [0, 0, 0], [0.328, 0.313, 0.306], 28,
    (x, y, z) => [x * (1 - 0.22 * y), y, z * (1 - 0.12 * y)])
  model.form(hair, [0, 0.073, -0.089], [0.351, 0.276, 0.268], 22)
  for (const s of sides) {
    model.form(skin, [s * 0.333, -0.052, -0.004], [0.065, 0.09, 0.051], 14)
    model.form(flush, [s * 0.351, -0.044, 0.031], [0.031, 0.044, 0.02], 12)
    model.form(hair, [s * 0.291, 0.083, 0.067], [0.049, 0.122, 0.088], 14,
      (x, y, z) => [x - 0.41 * s * y, y, z + 0.24 * y])
    model.form(0xf8875b, [s * 0.191, -0.081, 0.253], [0.08, 0.046, 0.016], 14,
      (x, y, z) => [x, y, z - 2.77 * s * x])
  }
  model.form(0x622437, [0, -0.186, 0.257], [0.095, 0.042, 0.026])
  model.form(white, [0, -0.182, 0.269], [0.085, 0.026, 0.019])
  model.form(0xff8662, [0, -0.051, 0.317], [0.11, 0.091, 0.097], 20)
}

function moustache(model: Sculpt) {
  // Thick, curled ends make the staff easy to recognise in silhouette.
  for (const s of sides) {
    model.sweep(hair,
      [[0, 0.03, -0.012], [s * 0.083, -0.003, 0.006], [s * 0.194, -0.032, -0.023],
        [s * 0.261, -0.021, -0.051], [s * 0.293, 0.03, -0.082]],
      t => Math.sin(Math.PI * t) ** 0.58 * (0.108 - 0.089 * t), 15, 14)
  }
}

function eyes(model: Sculpt) {
  for (const s of sides) {
    const oval = (x: number, y: number, z: number): Point => [x, y, z - s * x * 0.58]
    model.form(white, [s * 0.112, 0, 0.281], [0.079, 0.086, 0.05], 16, oval)
    model.form(black, [s * 0.092, -0.012, 0.33], [0.039, 0.057, 0.018], 16, oval)
    model.form(0xffffff, [s * 0.093 - 0.009, 0.011, 0.347], [0.009, 0.011, 0.008], 8)
  }
}

function dizzy(model: Sculpt) {
  for (const s of sides) {
    model.form(white, [s * 0.112, 0, 0.281], [0.079, 0.086, 0.05], 16,
      (x, y, z) => [x, y, z - s * x * 0.58])
    const spiral: Point[] = []
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      const a = TAU * 1.77 * t
      const x = 0.061 * (1 - t) * Math.sin(a)
      spiral.push([s * 0.112 + x, 0.062 * (1 - t) * Math.cos(a), 0.332 - s * 0.39 * x - 0.012 * (1 - t) ** 2])
    }
    model.sweep(black, spiral, 0.008, 32, 7)
  }
}

function toque(model: Sculpt) {
  model.surface((_u, v) => v <= 0.15 ? trim : white, 34, 10, (u, v) => {
    const r = 0.334 + 0.01 * Math.sin(Math.PI * v) - 0.026 * v
    return [r * Math.sin(u * TAU), 0.229 * v, r * Math.cos(u * TAU)]
  })
  model.form(white, [0, 0.315, 0], [0.411, 0.235, 0.39], 24)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU
    model.form(white, [Math.sin(a) * 0.263, 0.294 + 0.038 * Math.sin(a * 3), Math.cos(a) * 0.248],
      [0.17, 0.169, 0.17], 14)
  }
  model.form(white, [0.069, 0.386, -0.03], [0.239, 0.195, 0.249], 16)
  model.form(0xffac35, [0, 0.094, 0.329], [0.057, 0.057, 0.016], 16)
  model.form(0xffea99, [0, 0.098, 0.339], [0.039, 0.039, 0.009], 14)
}

function jacket(model: Sculpt) {
  const chest = (x: number, y: number) => {
    const normalized = (y - 0.829) / 0.475
    const r = 1 - normalized * 0.285
    return (Math.sqrt(Math.max(0, 1 - (x / (0.411 * r)) ** 2 - normalized ** 2)) * r - 0.089 * normalized) * 0.342
  }
  model.form(white, [0, 0.829, 0], [0.411, 0.475, 0.342], 30,
    (x, y, z) => [x * (1 - y * 0.285), y, z * (1 - y * 0.285) - 0.089 * y])
  for (const s of sides) {
    for (const y of [0.654, 0.816, 0.969]) {
      const x = s * 0.121
      model.form(trim, [x, y, chest(x, y) + 0.002], [0.03, 0.03, 0.022], 12)
    }
  }
  const seams: Point[] = []
  for (let i = 0; i <= 9; i++) {
    const y = 0.485 + 0.078 * i
    const x = -0.188 + 0.074 * Math.max(0, i - 7) ** 1.45
    seams.push([x, y, chest(x, y) + 0.003])
  }
  model.sweep(trim, seams, 0.009, 16, 7)
  model.form(red, [0, 1.195, -0.005], [0.291, 0.092, 0.256], 20)
  for (const s of sides) {
    model.form(red, [s * 0.059, 1.064, 0.263], [0.042, 0.099, 0.036], 14,
      (x, y, z) => [x - s * y, y, z - y * 1.65])
  }
  model.form(0xc51b36, [0, 1.146, 0.23], [0.063, 0.06, 0.046])
}

function sleeve(model: Sculpt, pointing = false) {
  model.form(white, [0, -0.122, 0.005], [0.133, 0.243, 0.133], 16)
  model.form(skin, [0, -0.355, 0.099], [0.094, 0.149, 0.102], 14,
    (x, y, z) => [x, y, z - y * 0.84])
  model.form((_u, v) => v > 0.34 && v < 0.54 ? trim : white, [0, -0.276, 0.054], [0.124, 0.078, 0.122], 16,
    (x, y, z) => [x, y + 0.59 * z, z - 0.3 * y])
  model.form(skin, [0, -0.458, 0.201], [0.103, 0.103, 0.113], 16)
  model.form(skin, [-0.076, -0.416, 0.224], [0.051, 0.058, 0.064], 12)
  for (const i of [-1, 0, 1]) {
    if (pointing && i === -1) {
      model.form(skin, [-0.054, -0.459, 0.346], [0.039, 0.041, 0.131], 12,
        (x, y, z) => [x - 0.51 * z, y, z * (1.36 - 0.36 * z * z)])
    } else {
      model.form(skin, [i * 0.055, -0.459, 0.274], [0.041, 0.071, 0.047], i === -1 ? 12 : 10)
    }
  }
}

function trouser(model: Sculpt) {
  model.form(trim, [0, 0.342, 0], [0.127, 0.254, 0.127], 16)
  model.form(black, [0, 0.083, 0.046], [0.141, 0.078, 0.213], 16,
    (x, y, z) => [x, Math.max(y, -0.92), z])
  model.form(0x422d36, [0, 0.117, 0.064], [0.135, 0.1, 0.188], 16)
}

export class Chef {
  readonly root = new Group()
  private readonly body = pivot(this.root)
  private readonly head = pivot(this.body, 0, 1.484, 0)
  private readonly hat = part(this.head, 'toque', toque)
  private readonly eyes = part(this.head, 'chef eyes', eyes, true)
  private readonly dizzy = part(this.head, 'chef stunned', dizzy)
  private readonly blink = part(this.head, 'chef blink', model => {
    for (const s of sides) {
      model.sweep(black, [[s * 0.062, 0.046, 0.304], [s * 0.127, 0.022, 0.301],
        [s * 0.195, 0.041, 0.269]], 0.011)
    }
  })
  private readonly moustache = part(this.head, 'moustache', moustache)
  private readonly limbs = sides.map(s => ({
    s,
    leg: part(this.root, 'trouser', trouser),
    arm: part(this.body, 'sleeve', sleeve, false, model => sleeve(model, true)),
    brow: part(this.head, 'chef brow', model => {
      model.sweep(hair, [[-0.095, -0.009, 0.018], [0.007, 0.014, 0], [0.1, 0.007, -0.046]], 0.035)
    }),
  }))
  private phase = 0
  private clock = 0

  constructor() {
    part(this.head, 'chef face', face)
    part(this.body, 'jacket', jacket)
    this.hat.position.y = 0.157
    this.eyes.position.y = 0.041
    this.dizzy.position.y = 0.041
    this.moustache.position.set(0, -0.115, 0.318)
    this.update(0, 0, 0, 0)
  }

  /** Windup and pounce each run from 0 to 1, and are zero outside their animation. */
  update(time: number, speed: number, angry: number, stun: number, windup = 0, pounce = 0, carrying = 0) {
    const dt = Math.min(0.1, Math.max(0, time - this.clock))
    this.clock = time
    const reach = pulse(pounce, 0, 0.33, 1)
    const coil = pounce > 0 ? 1 - ease(pounce / 0.22) : ease(windup)
    const air = Math.sin(Math.PI * pounce)
    const walking = clamp(speed * 3) * (1 - air)
    const warn = windup || pounce ? 0 : angry * (1 - clamp(speed * 3))
    this.phase += walking * dt * (8 + 6 * speed)
    const step = Math.sin(this.phase) * walking
    const heel = Math.cos(this.phase) * walking
    const stride = step * (0.162 + 0.129 * angry)
    const dizzy = Math.sin(time * 8.1) * stun
    const shake = Math.sin(time * 34) * coil
    this.body.position.set(0.043 * step + 0.018 * shake,
      0.063 * step ** 2 + 0.009 * Math.sin(time * 3.3) - stun * 0.054 + 0.18 * air, -0.083 * coil)
    this.body.rotation.set(0.085 * speed + 0.046 * angry + 0.15 * coil + 0.236 * reach,
      -0.147 * step * (1 - carrying), 0.061 * step * (1 - carrying) + 0.142 * dizzy + 0.027 * shake)
    this.body.scale.set(1 + 0.124 * coil, 1 - 0.177 * coil + 0.05 * reach, 1 + 0.046 * coil)
    this.head.rotation.set(-0.068 * speed + 0.087 * angry - 0.148 * stun - 0.29 * reach,
      0.079 * step, -0.062 * step + 0.079 * dizzy)
    this.hat.rotation.set(-0.093 * speed - 0.185 * reach, 0, -0.091 * step - 0.143 * stun)
    this.hat.scale.y = 1 + Math.abs(heel) * 0.06 + 0.094 * dizzy - 0.063 * coil
    this.moustache.rotation.z = 0.063 * Math.sin(time * 13) * angry + 0.088 * shake
    const blink = pulse(time % 3.54, 1.95, 2, 2.065)
    this.dizzy.visible = stun > 0.11
    this.blink.visible = blink > 0.44 && !this.dizzy.visible
    this.eyes.visible = !this.blink.visible && !this.dizzy.visible
    this.eyes.scale.y = 1 - 0.187 * angry - 0.34 * blink
    for (const { s, arm, leg, brow } of this.limbs) {
      brow.position.set(s * 0.119, 0.116 - 0.031 * angry, 0.309)
      brow.scale.x = s
      brow.rotation.z = s * (0.18 + 0.31 * angry - 0.46 * stun)
      leg.position.set(s * (0.177 + 0.046 * coil),
        Math.max(0, heel * s) * 0.136 + 0.041 * step ** 2 + air * (0.236 + 0.055 * s), stride * s - 0.27 * air)
      leg.rotation.set(-0.271 * step * s + air * (0.518 + 0.204 * s), 0.121 * s, 0)
      arm.position.set(s * 0.344, 1.06, -0.019)
      arm.scale.x = s
      const swing = (0.53 * step * s - 0.633 * angry) * (1 - coil) + 0.84 * coil
      const point = s > 0 ? warn : 0
      arm.morphTargetInfluences![0] = point
      arm.rotation.set(swing * (1 - reach) - 1.562 * reach - point * 1.16,
        0.091 * s + point * 0.37 * Math.sin(time * 12),
        s * (0.24 + 0.161 * speed + 1.01 * stun + 0.46 * coil - 0.21 * reach) + 0.29 * point)
      if (carrying > 0) {
        arm.rotation.x += (-0.97 - arm.rotation.x) * carrying
        arm.rotation.y *= 1 - carrying
        arm.rotation.z += (s * 0.06 - arm.rotation.z) * carrying
      }
    }
  }
}
