import { Group, Vector3 } from 'three'
import { clamp, ease, part, pivot, pulse, sides, TAU, type Sculpt } from './model'

type Animal = 'bear' | 'rabbit' | 'penguin'
type Ring = [radius: number, height: number, color: number]
type Guest = {
  species: Animal
  shirt: number
  drink: boolean
  side: 1 | -1
  accessory?: 'glasses' | 'flower'
}

const vanilla = 0xfff1d9
const blueberry = 0x253652
const cocoa = 0xb66d43
const ink = 0x27192d
const peach = 0xff9985
const yolk = 0xffaf24
const cherry = 0xe42e41
export const coat = { rabbit: vanilla, penguin: blueberry, bear: cocoa }

// Keep the inner ear and its rim on one surface so they stay clean in profile.
function ear(m: Sculpt, rabbit: boolean, s: number) {
  const radii = [0.01, 0.4, 0.608, 0.633, 0.88, 1, 0.94, 0.743, 0.442, 0.001]
  const depths = [0.794, 0.772, 0.717, 0.782, 0.475, 0, -0.34, -0.67, -0.897, -1]
  const lining = rabbit ? peach : 0x793d38
  const fur = rabbit ? vanilla : cocoa
  m.surface((_u, v) => v < 0.3 ? lining : fur, 16, 9, (u, v) => {
    const row = Math.round(v * 9)
    const x = radii[row]! * Math.sin(u * TAU)
    const y = radii[row]! * Math.cos(u * TAU)
    const z = depths[row]!
    return rabbit
      ? [s * 0.154 + 0.103 * (x + s * 0.633 * y), 0.379 + (0.283 + s * 0.022) * y, -0.013 + 0.083 * z - 0.056 * s * y]
      : [s * 0.234 + 0.124 * x, 0.211 + 0.127 * y, -0.018 + 0.091 * z]
  })
}

export function face(m: Sculpt, { species: animal, accessory }: Pick<Guest, 'species' | 'accessory'>, blink = false) {
  const fur = coat[animal]
  const beak = animal === 'penguin'
  m.form(fur, [0, 0, 0], [0.341, 0.306, 0.296], 20, (x, y, z) => [x * (1 - y * 0.094), y, z])
  if (beak) {
    m.surface(vanilla, 28, 6, (u, v) => {
      const x = 0.254 * Math.sin(u * TAU) * v
      const dy = Math.cos(u * TAU)
      const y = -0.02 + 0.235 * dy * v - 0.101 * Math.max(dy, 0) ** 17 * v
      const r = 1 - (x / (0.341 * (1 - 0.094 * y / 0.306))) ** 2 - (y / 0.306) ** 2
      return [x, y, 0.296 * Math.sqrt(r) + 0.007]
    })
    m.sweep(blueberry, [[0, 0.237, 0], [-0.02, 0.325, 0], [-0.105, 0.344, -0.038]], 0.047, 7, 6)
    m.form(yolk, [0, -0.07, 0.295], [0.105, 0.061, 0.087], 12,
      (x, y, z) => [x, y - 0.16 * z, z * (1 + 0.225 * y)])
    m.sweep(ink, [[-0.068, -0.077, 0.361], [0, -0.089, 0.382], [0.068, -0.077, 0.361]], 0.007, 6, 5)
  } else {
    m.form(animal === 'bear' ? 0xffd097 : 0xfffbef, [0, -0.086, 0.243], [0.148, 0.112, 0.085], 12)
    const r = animal === 'bear' ? 0.061 : 0.041
    m.form(animal === 'bear' ? ink : 0xec706c, [0, -0.053, 0.325], [r, r * 0.68, r * 0.72], 9,
      (x, y, z) => [x * (1 + 0.286 * y), y, z])
    m.sweep(ink, [[-0.044, -0.103, 0.327], [0, -0.123, 0.329], [0.044, -0.103, 0.327]], 0.01, 7, 5)
  }
  for (const s of sides) {
    if (!beak) ear(m, animal === 'rabbit', s)
    const eyeZ = beak ? 0.28 : 0.274
    m.form(ink, [s * 0.126, 0.018, eyeZ], [0.041, blink ? 0.011 : 0.061, 0.028], 10,
      (x, y, z) => [x, y - (blink ? 1.39 * x * x : 0), z - s * x * 0.417])
    m.form(0xffffff, [s * 0.126 - 0.008, 0.037, eyeZ + (blink ? -0.06 : 0.022)], [0.013, 0.014, 0.011], 6)
    m.form(peach, [s * 0.206, -0.076, beak ? 0.235 : 0.23], [0.042, 0.021, 0.01], 8,
      (x, y, z) => [x, y, z - 2.58 * s * x])
  }
  if (accessory === 'glasses') {
    for (const s of sides) {
      m.surface(0xffca53, 16, 5, (u, v) => {
        const r = 0.089 + 0.009 * Math.cos(v * TAU)
        const x = Math.cos(u * TAU) * r
        return [s * 0.129 + x, 0.024 + Math.sin(u * TAU) * r, 0.311 + 0.009 * Math.sin(v * TAU) - s * x * 0.31]
      })
      m.sweep(0xffca53, [[s * 0.217, 0.024, 0.282], [s * 0.282, 0.061, 0.216],
        [s * 0.312, 0.124, 0.066], [s * 0.291, 0.15, 0]], 0.009, 8, 5)
    }
    m.sweep(0xffca53, [[-0.047, 0.034, 0.339], [0, 0.048, 0.348], [0.047, 0.034, 0.339]], 0.011, 6, 5)
  } else if (accessory === 'flower') {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5
      m.form(0xff6687, [0.154 + 0.046 * Math.sin(a), 0.283 + 0.046 * Math.cos(a), 0.092],
        [0.039, 0.039, 0.029], 7)
    }
    m.form(yolk, [0.154, 0.283, 0.116], [0.037, 0.037, 0.024], 8)
  }
}

// A coloured profile revolved around the Y axis. All of a place setting is
// baked into the seated body, so its plates and cups don't need more draws.
export function lathe(m: Sculpt, x: number, y: number, z: number, profile: Ring[], segments = 12) {
  const row = (v: number) => profile[Math.round(v * (profile.length - 1))]!
  m.surface((_u, v) => row(v)[2], segments, profile.length - 1, (u, v) => {
    const [r, h] = row(v)
    return [x + r * Math.sin(TAU * u), y + h, z + r * Math.cos(TAU * u)]
  })
}

function soda(m: Sculpt, x: number, y: number, z: number, size = 1) {
  const profile: Ring[] = [
    [0, 0, cherry], [0.077, 0, cherry], [0.083, 0.064, cherry], [0.084, 0.067, vanilla],
    [0.089, 0.135, vanilla], [0.089, 0.137, cherry], [0.095, 0.2, cherry], [0.103, 0.206, vanilla],
    [0.103, 0.224, vanilla], [0, 0.231, vanilla],
  ]
  lathe(m, x, y, z, profile.map(([r, h, color]) => [r * size, h * size, color]))
  m.sweep(cherry, [[x, y + 0.216 * size, z], [x, y + 0.308 * size, z],
    [x, y + 0.344 * size, z - 0.093 * size]], 0.013, 6, 5)
}

function placeSetting(m: Sculpt, { side, drink }: Guest) {
  const x = side * 0.191
  const y = 1.038 - 0.675
  const z = 0.94
  lathe(m, x, y, z, [
    [0.17, 0, 0xc48450], [0.222, 0.019, vanilla], [0.232, 0.041, vanilla],
    [0.213, 0.044, yolk], [0.178, 0.028, vanilla], [0, 0.028, vanilla],
  ], 16)
  if (drink) {
    lathe(m, x, y, z, [
      [0.116, 0.028, 0xe58b35], [0.138, 0.068, 0xffbc59], [0.139, 0.072, 0x703321],
      [0.143, 0.113, 0x6a3122], [0.153, 0.121, yolk], [0.155, 0.133, cherry],
      [0.162, 0.143, 0x95c440], [0.151, 0.157, 0x99c84a], [0.137, 0.164, 0xffc064],
      [0.122, 0.204, 0xf6a43f], [0.082, 0.232, 0xf9b44d], [0, 0.24, 0xffce6b],
    ])
  } else {
    lathe(m, x, y, z, [
      [0.14, 0.028, 0xd08036], [0.15, 0.051, 0xffc463], [0.13, 0.073, 0xc26729],
      [0.145, 0.085, 0xffc463], [0.139, 0.111, 0xd78534], [0, 0.113, 0xe5a14a],
    ])
    m.form(cherry, [x + 0.046, y + 0.147, z - 0.036], [0.047, 0.049, 0.043], 8)
    m.form(vanilla, [x - 0.026, y + 0.149, z + 0.007], [0.074, 0.055, 0.073], 8)
    soda(m, -side * 0.269, y, 0.837)
  }
}

function seated(m: Sculpt, guest: Guest) {
  const { species, shirt } = guest
  const bird = species === 'penguin'
  for (const s of sides) {
    m.form(blueberry, [s * 0.139, 0.081, 0.232], [0.105, 0.081, 0.269], 10)
    m.form(blueberry, [s * 0.139, -0.083, 0.487], [0.093, 0.225, 0.084], 8)
    m.form(bird ? yolk : ink, [s * 0.139, -0.278, 0.533], [0.102, 0.08, 0.133], 10)
  }
  m.form(bird ? blueberry : shirt, [0, 0.292, 0], [0.259, 0.292, 0.237], 14,
    (x, y, z) => [x * (1 - 0.215 * y), y, z * (1 - 0.166 * y)])
  if (bird) m.form(vanilla, [0, 0.274, 0.089], [0.207, 0.25, 0.166], 12)
  const bow = bird ? shirt : vanilla
  for (const s of sides) {
    m.form(bow, [s * 0.067, 0.45, 0.188], [0.072, 0.052, 0.036], 8,
      (x, y, z) => [x, y * (1 + s * 0.46 * x), z])
  }
  m.form(yolk, [0, 0.454, 0.215], [0.04, 0.038, 0.026], 7)
  placeSetting(m, guest)
}

function treat(m: Sculpt, { species, drink }: Guest) {
  m.form(coat[species], [0, 0, 0], [0.083, 0.085, 0.081], 10)
  if (drink) {
    soda(m, 0, -0.057, 0.093, 0.795)
  } else {
    m.surface((_u, v) => v < 0.5 ? 0xff83aa : 0xf8b251, 16, 8, (u, v) => {
      const r = 0.082 + 0.042 * Math.cos(v * TAU)
      return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r + 0.104, 0.042 * Math.sin(v * TAU)]
    })
    for (const s of sides) m.form(vanilla, [s * 0.058, 0.161, 0.039], [0.018, 0.008, 0.006], 6)
  }
}

const forward = new Vector3(0, 0, 1)
const reach = new Vector3()

function seat(root: Group, x: number, z: number, wall: number, guest: Guest, phase: number) {
  const { species, side, shirt, drink } = guest
  const bench = pivot(root, x, 0, z)
  bench.rotation.y = wall
  const diner = pivot(bench, side * 1.26, 0.675, 0.416)
  diner.rotation.y = -side * Math.PI / 2
  const origin = diner.getWorldPosition(new Vector3())
  const yaw = wall + diner.rotation.y
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const key = 'booth ' + species
  const top = species === 'penguin' ? blueberry : shirt
  const body = part(diner, key + ' chair ' + shirt + side + drink, m => seated(m, guest))
  const head = part(diner, key + (guest.accessory ?? ''), m => face(m, guest), false, m => face(m, guest, true))
  const meal = part(diner, key + (drink ? ' soda' : ' donut'), m => treat(m, guest))
  const arm = part(diner, 'sleeve ' + top, m => {
    m.form(top, [0, 0, 0.477], [0.081, 0.081, 0.567], 10, (a, b, c) => [a, b - 0.44 * (1 - c * c), c])
  })
  const wave = part(diner, key + ' wave ' + top, m => {
    m.form(top, [0, 0, 0.139], [0.087, 0.087, 0.194], 10)
    m.form(coat[species], [0, 0, 0.31], [0.087, 0.086, 0.096], 10)
  })
  for (const mesh of [body, wave, arm, meal]) mesh.castShadow = false
  wave.position.set(side * 0.222, 0.404, 0.027)
  arm.position.set(-side * 0.21, 0.393, 0.026)

  return (time: number, player: { x: number; z: number }, excitement: number) => {
    const t = time + phase
    const dx = player.x - origin.x
    const dz = player.z - origin.z
    const angle = Math.atan2(Math.abs(dx * cos - dz * sin), dx * sin + dz * cos)
    const look = ease((7.3 - Math.hypot(dx, dz)) / 5.1)
    const cheer = clamp(excitement)
    const cycle = t % (drink ? 6.87 : 5.72)
    const bite = ease((cycle - 1.8) / 0.52) * ease((3.52 - cycle) / 0.53) * (1 - cheer)
    const chew = (0.5 + 0.5 * Math.sin(t * 15)) * bite
    const attention = Math.max(look, cheer)
    const turn = (0.37 + 0.18 * Math.sin(t * 1.28)) * (1 - attention) + Math.min(1.37, angle) * attention
    head.position.set(0, 0.749 - 0.025 * chew + 0.009 * Math.sin(t * 3.8) + 0.061 * cheer, 0.055 + 0.039 * bite)
    head.rotation.set(0.112 * bite - 0.102 * attention, side * turn * (1 - bite),
      0.056 * Math.sin(t * 2.54) + 0.106 * cheer * Math.sin(t * 12))
    head.morphTargetInfluences![0] = Math.max(pulse(t % 3.17, 0.88, 0.971, 1.061), 0.82 * bite, cheer)
    wave.scale.z = 1 + 0.14 * cheer
    wave.rotation.set(0.548 - (1.17 + 0.29 * Math.sin(t * 12)) * cheer, 0.143 * side,
      -side * (0.089 + 0.33 * cheer), 'ZXY')
    const mouth = drink ? -0.016 : 0.092
    meal.position.set(-side * 0.179 * (1 - bite),
      0.382 + (mouth + (species === 'penguin' ? 0.03 : 0)) * bite - 0.022 * chew,
      drink ? 0.368 + 0.014 * bite : 0.406 + 0.036 * bite)
    meal.rotation.y = side * 0.68 * (1 - bite)
    reach.subVectors(meal.position, arm.position)
    arm.scale.z = reach.length()
    arm.quaternion.setFromUnitVectors(forward, reach.normalize())
  }
}

/** Local booth axes match the furniture in art/diner. +Z points toward the aisle. */
export class Guests {
  readonly group = new Group()
  private readonly diners = [
    seat(this.group, -12.96, -4.95, Math.PI / 2,
      { species: 'bear', side: -1, shirt: 0x04a5a2, drink: true, accessory: 'glasses' }, 0.4),
    seat(this.group, -12.96, -4.95, Math.PI / 2,
      { species: 'rabbit', side: 1, shirt: 0xb275de, drink: false, accessory: 'flower' }, 2.8),
    seat(this.group, -12.96, 4.95, Math.PI / 2, { species: 'penguin', side: 1, shirt: cherry, drink: false }, 1.2),
    seat(this.group, 12.96, -4.95, -Math.PI / 2, { species: 'bear', side: -1, shirt: 0xffa31f, drink: false }, 4.1),
    seat(this.group, 12.96, 4.95, -Math.PI / 2, { species: 'rabbit', side: 1, shirt: 0x0088b6, drink: true }, 1.76),
    seat(this.group, 5.6, 10.88, Math.PI, { species: 'penguin', side: -1, shirt: 0x22d3bd, drink: true }, 5.34),
  ]

  constructor() {
    this.update(0, { x: 0, z: 0 }, 0)
  }

  update(time: number, player: { x: number; z: number }, excitement: number) {
    for (const animate of this.diners) animate(time, player, excitement)
  }
}
