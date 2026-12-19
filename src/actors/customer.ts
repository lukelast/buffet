import { heavy } from '../art/signs'
import { paint } from '../art/kit'
import { Group, Vector3, Sprite, SpriteMaterial } from 'three'
import { makeDish } from '../food'
import { counters, counterSize } from '../game/map'
import { coat, face, lathe } from './guests'
import { clamp, ease, part, pivot, pulse, sides, TAU, type Sculpt } from './model'

const cream = 0xfff5d8
const honey = 0xffa712
const cherry = 0xee3942
const denim = 0x137da4
const pink = 0xf84a7c
const mint = 0x02b7ab
const forward = new Vector3(0, 0, 1)
const axis = new Vector3()

function hat(m: Sculpt) {
  m.form(cherry, [0, 0.217, 0.014], [0.269, 0.139, 0.25], 18)
  m.form(0xff5240, [0, 0.218, 0.225], [0.269, 0.027, 0.14], 18,
    (x, y, z) => [x, y - 0.49 * z - 1.6 * x * x, z - 0.64 * x * x])
  m.form(honey, [0, 0.356, 0.014], [0.039, 0.021, 0.039], 10)
  m.form(cream, [0, 0.278, 0.231], [0.071, 0.053, 0.024], 12,
    (x, y, z) => [x, y, z - 1.8 * y])
  m.surface(cherry, 10, 1, (u, v) => {
    const r = v * (Math.round(10 * u) % 2 ? 0.022 : 0.054)
    const y = 0.86 * r * Math.cos(u * TAU)
    return [r * Math.sin(u * TAU), 0.278 + y, 0.258 - 0.78 * y]
  })
}

function outfit(m: Sculpt, bunny: boolean) {
  if (bunny) {
    lathe(m, 0, 0, 0, [
      [0, -0.213, 0xb72458], [0.264, -0.24, 0xb72458], [0.296, -0.238, pink],
      [0.298, -0.215, pink], [0.295, -0.21, cream], [0.287, -0.182, cream],
      [0.286, -0.18, pink], [0.251, -0.072, pink], [0.207, 0.02, pink],
      [0.214, 0.124, pink], [0.154, 0.218, pink], [0, 0.22, pink],
    ], 22)
    for (const s of sides) {
      m.form(cream, [s * 0.078, 0.145, 0.168], [0.094, 0.08, 0.044], 12,
        (x, y, z) => [x, y + s * x * 0.18, z - s * x * 0.97 - 0.41 * y])
      m.form(mint, [s * 0.088, 0.02, -0.207], [0.089, 0.065, 0.046], 10,
        (x, y, z) => [x, y * (1 + s * 0.48 * x), z])
    }
    m.form(mint, [0, 0.02, -0.241], [0.048, 0.042, 0.034], 9)
    for (const h of [0.091, 0.023]) m.form(honey, [0, h, 0.215], [0.026, 0.025, 0.016], 8)
  } else {
    m.form(honey, [0, 0.026, 0], [0.268, 0.248, 0.251], 18)
    m.form(denim, [0, -0.077, 0], [0.289, 0.235, 0.277], 18,
      (x, y, z) => [x, y * (y > 0 ? 0.47 : 1), z])
    for (const s of sides) {
      m.sweep(denim, [[s * 0.131, -0.07, -0.212], [s * 0.145, 0.119, -0.176],
        [s * 0.147, 0.228, 0], [s * 0.134, 0.131, 0.183], [s * 0.11, -0.081, 0.239]],
      0.043, 13, 8)
      m.form(honey, [s * 0.117, 0.035, 0.239], [0.033, 0.033, 0.019], 9)
    }
    m.form(0x239fc3, [0, -0.086, 0.259], [0.093, 0.084, 0.028], 11,
      (x, y, z) => [x, Math.min(y, 0.31), z])
  }
  m.form(bunny ? coat.rabbit : coat.bear, [0, -0.16, -0.274], [0.102, 0.102, 0.095], 12)
}

function sneaker(m: Sculpt, color: number) {
  m.form(cream, [0, -0.042, 0.039], [0.109, 0.045, 0.149], 12,
    (x, y, z) => [x, Math.max(y, -0.87), z])
  m.form(color, [0, 0.008, 0.029], [0.106, 0.081, 0.143], 14)
  for (const z of [0.082, 0.118]) {
    m.form(cream, [0, 0.121 - z * 0.42, z], [0.064, 0.012, 0.011], 8,
      (a, b, c) => [a, b - a * a * 1.6, c])
  }
}

function plate(m: Sculpt) {
  lathe(m, 0, 0, 0, [
    [0, -0.035, cream], [0.197, -0.035, cream], [0.312, 0.003, cream],
    [0.34, 0.038, cream], [0.342, 0.052, honey], [0.329, 0.065, honey],
    [0.316, 0.061, cream], [0.255, 0.019, cream], [0.223, 0, cream], [0, 0, cream],
  ], 28)
}

function cheer() {
  const map = paint(288, 136, c => {
    const bubble = new Path2D('M50 8 H238 Q278 8 278 49 V64 Q278 104 238 104 H164 L135 127 L139 104 H50 Q10 104 10 64 V49 Q10 8 50 8Z')
    c.fillStyle = '#ffdf36'
    c.lineJoin = 'round'
    c.lineWidth = 10
    c.strokeStyle = '#2d1931'
    c.fill(bubble)
    c.stroke(bubble)
    c.font = '79px ' + heavy
    c.fillStyle = '#2d1931'
    c.textAlign = 'center'
    c.fillText('YOINK!', 144, 84)
  })
  const label = new Sprite(new SpriteMaterial({ map, depthWrite: false, fog: false, rotation: .09 }))
  return label
}

/** Local +Z is forward. The stage owns route position and facing. */
export class Customer {
  readonly root = new Group()
  private readonly body = pivot(this.root)
  private readonly head
  private readonly limbs
  private readonly tray = pivot(this.root)
  private readonly cheer = cheer()
  private readonly meals = counters.map(counter => makeDish(counter.dish, true))
  private readonly source = new Vector3()
  private readonly bunny: boolean
  private phase = 0
  private clock = 0
  private carrying = -1
  private transferTime = -1

  constructor(index: number) {
    const bunny = this.bunny = index === 1
    const species = bunny ? 'rabbit' : 'bear'
    const key = 'customer ' + species
    const head = (m: Sculpt, blink = false) => {
      face(m, { species, accessory: bunny ? 'flower' : undefined }, blink)
      if (!bunny) hat(m)
    }
    this.head = part(this.body, key + ' head', m => head(m), false, m => head(m, true))
    this.head.scale.setScalar(bunny ? 0.967 : 1.109)
    part(this.body, key + ' outfit', m => outfit(m, bunny))
    part(this.tray, 'customer plate', plate, true)
    this.limbs = sides.map(s => ({
      s,
      shoe: part(this.root, key + ' shoe', m => sneaker(m, bunny ? mint : cherry)),
      leg: part(this.root, key + ' leg', m => {
        m.form(bunny ? coat.rabbit : denim, [0, 0, 0.5], [0.09, 0.09, 0.615], 12)
      }),
      arm: part(this.root, key + ' arm', m => {
        m.form(coat[species], [0, 0, 0.64], [0.075, 0.075, 0.429], 12)
        m.form(bunny ? pink : honey, [0, 0, 0.235], [0.093, 0.093, 0.39], 12)
      }),
      paw: part(this.root, key + ' paw', m => {
        m.form(coat[species], [0, 0, 0], [0.093, 0.084, 0.098], 12)
        m.form(coat[species], [-0.061, 0.042, 0.007], [0.045, 0.044, 0.056], 8)
      }),
    }))
    this.root.add(this.cheer)
    this.update(0, 0, 0, -1, 0, false)
  }

  update(time: number, speed: number, reach: number, carrying: number, plateX: number, gold: boolean) {
    if (time < this.clock) this.transferTime = -1
    const dt = Math.min(0.1, Math.max(0, time - this.clock))
    this.clock = time
    const meal = this.meals[carrying]
    if (carrying !== this.carrying) {
      const previous = this.meals[this.carrying]
      if (previous) this.tray.remove(previous)
      if (meal) {
        this.tray.add(meal)
        // The regular turns home immediately. Keep the start of the toss
        // fixed on the buffet as the receiving plate swings around.
        this.source.set(plateX, counterSize.top + 0.113, counters[carrying]!.z)
      }
      this.carrying = carrying
      this.transferTime = time
    }
    const age = meal ? time - this.transferTime : 1
    this.cheer.visible = gold && age < 1.1
    if (this.cheer.visible) {
      const scale = ease(age / .15) * ease((1.1 - age) / .17)
      this.cheer.scale.set(1.64, .77, 1).multiplyScalar(scale)
      this.cheer.position.y = (this.bunny ? 2.12 : 1.96) + .13 * age
    }
    const catchDish = 1 - ease(age / 0.42)
    const windup = pulse(reach, 0.07, 0.32, 0.62)
    const tiptoe = Math.max(ease((reach - 0.3) / 0.61), catchDish)
    const hold = meal ? 1 : Math.max(ease(reach / 0.68), 1 - ease((time - this.transferTime) / 0.24))
    const settle = pulse(age, 0.2, 0.37, 0.58)
    const happy = pulse(age, 0.23, 0.48, 0.87)
    const t = time + (this.bunny ? 1.7 : 0)
    const walk = clamp(speed * 2.5) * (1 - tiptoe)
    this.phase += (this.bunny ? 13.4 : 11.9) * dt * speed
    const step = Math.sin(this.phase) * walk
    const lift = Math.cos(this.phase) * walk
    const bounce = (this.bunny ? 0.063 : 0.042) * lift ** 2
    const sway = 0.034 * lift
    const height = 0.604 + bounce + 0.008 * Math.sin(t * 3.3) + 0.099 * tiptoe - 0.055 * windup - 0.028 * settle
    this.body.position.set(sway, height, 0.083 * tiptoe - 0.047 * windup)
    this.body.rotation.set(0.093 * speed + 0.087 * tiptoe, 0.162 * step * (1 - hold), 0.077 * lift)
    this.head.position.set(0, (this.bunny ? 0.404 : 0.458) + 0.029 * happy - 0.18 * bounce, 0.021)
    this.head.rotation.set(-0.089 * speed + 0.122 * hold - 0.196 * tiptoe - 0.213 * happy,
      0.235 * Math.sin(t * 1.64) * (1 - hold) - 0.114 * step, -0.131 * lift + 0.156 * happy)
    this.head.morphTargetInfluences![0] = Math.max(happy, pulse(t % 3.19, 1.09, 1.174, 1.26))

    // The plate stays level through the walk. Extend from the toes, then
    // pull the catch in, with a little dip as its weight hits both paws.
    this.tray.visible = !!meal
    this.tray.position.set(sway, height - 0.017 + 0.473 * tiptoe - 0.035 * settle, 0.574 + 0.175 * tiptoe)
    this.tray.rotation.set(0.064 + 0.102 * settle, 0, -0.047 * step)
    if (meal) {
      this.tray.scale.setScalar(0.58 + 0.35 * ease(age / 0.19))
      const fly = clamp(age / 0.275)
      const remaining = 1 - ease(fly)
      const size = 0.498 + 0.356 * remaining + 0.081 * pulse(age, 0.23, 0.34, 0.52)
      meal.scale.setScalar(size / this.tray.scale.x)
      meal.position.set(0, 0, 0)
      if (remaining > 0) {
        this.tray.worldToLocal(meal.position.copy(this.source)).multiplyScalar(remaining)
        const arc = Math.sin(Math.PI * fly)
        meal.position.y += 0.47 * arc
        meal.position.z += 0.37 * arc
      }
      meal.rotation.y = -0.72 * remaining
    }
    for (const { s, leg, shoe, arm, paw } of this.limbs) {
      const up = Math.max(0, lift * s)
      shoe.position.set(s * 0.128, 0.081 + 0.124 * up + 0.037 * tiptoe, 0.189 * step * s)
      shoe.rotation.set(0.289 * up + 0.319 * tiptoe, s * 0.129, 0)
      leg.position.copy(shoe.position)
      axis.set(s * 0.118 + sway, height - 0.137, 0.056 * tiptoe).sub(shoe.position)
      leg.scale.z = axis.length()
      leg.quaternion.setFromUnitVectors(forward, axis.normalize())

      arm.position.set(s * (this.bunny ? 0.197 : 0.237), 0.103, 0.013)
        .applyQuaternion(this.body.quaternion).add(this.body.position)
      paw.scale.x = s
      paw.position.set(s * 0.324 + sway, height - 0.178 + step ** 2 * 0.064, 0.072 - 0.212 * s * step)
      axis.set(s * (0.215 + 0.049 * tiptoe), -0.079, -0.147).applyQuaternion(this.tray.quaternion).add(this.tray.position)
      paw.position.lerp(axis, hold)
      axis.subVectors(paw.position, arm.position)
      arm.scale.z = axis.length()
      arm.quaternion.setFromUnitVectors(forward, axis.normalize())
    }
  }
}
