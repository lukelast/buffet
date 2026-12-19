import {
  BoxGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Object3D, RingGeometry, Shape,
  ShapeGeometry, SphereGeometry, Vector3, type BufferGeometry, type Material,
} from 'three'
import { clamp } from '../game/map'
import { makeDish, type Dish } from '../food'
import { counters } from '../game/map'

const TAU = Math.PI * 2
const golds = [0xffbd10, 0xfff38d, 0xff7c06, 0xffdc15]
const confetti = [0xffc523, 0xff3f63, 0x21e2cf, 0x51d7ff, 0xff772a, 0xfffbaf, 0x9365f9]
const greens = [0x6eb009, 0xadd823, 0xd9ff48, 0x94cc14]
const crumbs: Record<Dish, number[]> = {
  burger: [0xffbe43, 0xff5a2e, 0xffe249, 0x8cd832],
  cake: [0xffecdb, 0xff2363, 0xff8ca7, 0xffcd83],
  pancakes: [0xffe896, 0xff8200, 0xffc13f, 0x773ccd],
  sushi: [0xfffdf0, 0xff7540, 0x3bddb8],
  pizza: [0xff6928, 0xffb800, 0xffea55, 0xff3a26],
  chicken: [0xff8113, 0xf49524, 0xffde59, 0xffc257],
}
const colors = new Color()
const model = new Object3D()
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
type Particle = {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  g: number; t: number; life: number; radius: number; color: number; spin: number
}

function sparkle() {
  const star = new Shape()
  star.moveTo(0, 1)
  for (let i = 1; i <= 10; i++) {
    const a = i / 10 * TAU
    const r = i % 2 ? 0.49 : 1
    star.lineTo(Math.sin(a) * r, Math.cos(a) * r)
  }
  return new ShapeGeometry(star)
}

// One dynamic instance buffer per silhouette, with no draws when empty.
class Spray {
  readonly mesh: InstancedMesh
  private items: Particle[] = []
  constructor(geometry: BufferGeometry, material: Material, private mode: 'paper' | 'smoke' | 'star') {
    this.mesh = new InstancedMesh(geometry, material, 300)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.count = 0
  }

  scatter(p: Vector3, count: number, palette: number[], force: number, radius: number, life: number, g: number, bias?: Vector3) {
    for (let i = 0; i < count; i++) {
      const angle = i / count * TAU + random(-0.35, 0.35)
      const speed = force * random(0.42, 1.15)
      this.items.push({
        x: p.x, y: p.y, z: p.z,
        vx: Math.sin(angle) * speed + (bias?.x ?? 0),
        vy: random(0.18, 1.35) * force + (bias?.y ?? 0),
        vz: Math.cos(angle) * speed + (bias?.z ?? 0),
        g, t: 0, life: random(0.7, 1.15) * life, radius: random(0.5, 1.32) * radius,
        color: palette[i % palette.length]!, spin: random(-12, 12),
      })
    }
  }

  // Split the spray into two outward fans. Start clear of the player's eyes.
  fan(p: Vector3, yaw: number, count: number, palette: number[], force: number, radius: number) {
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? -1 : 1
      const lateral = side * random(2, 5.5) * force
      const depth = random(-1.75, 1.45)
      this.items.push({
        x: p.x + side * Math.cos(yaw) * .38, y: p.y, z: p.z - side * Math.sin(yaw) * .38,
        vx: lateral * Math.cos(yaw) + depth * Math.sin(yaw),
        vy: random(-.95, 6.15) * force,
        vz: -lateral * Math.sin(yaw) + depth * Math.cos(yaw),
        g: 15, t: 0, life: random(.43, .86), radius: random(.5, 1.22) * radius,
        color: palette[i % palette.length]!, spin: random(-11, 11),
      })
    }
  }

  clear() {
    this.items.length = this.mesh.count = 0
  }

  update(dt: number, yaw: number) {
    let count = 0
    for (const p of this.items) {
      p.t += dt
      const t = p.t / p.life
      if (t >= 1 || p.y < -0.2 || count >= 300) continue
      p.vy -= dt * p.g
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const s = p.radius * Math.min(1, 0.32 + t * 6) * (1 - t ** 2)
      model.position.set(p.x, p.y, p.z)
      model.scale.setScalar(s)
      if (this.mode === 'paper') {
        model.rotation.set(p.spin * p.t, 2.1 * p.t, p.spin * p.t * 1.4)
      } else if (this.mode === 'star') {
        model.rotation.set(-0.45, yaw, p.spin * p.t * 0.57, 'YXZ')
      } else {
        model.rotation.set(0, 0, 0)
      }
      model.updateMatrix()
      this.mesh.setMatrixAt(count, model.matrix)
      this.mesh.setColorAt(count, colors.setHex(p.color))
      this.items[count++] = p
    }
    this.items.length = this.mesh.count = count
    this.mesh.visible = count > 0
    if (count > 0) {
      this.mesh.instanceMatrix.needsUpdate = true
      this.mesh.instanceColor!.needsUpdate = true
    }
  }
}

export class Effects {
  group = new Group()
  private paper = new Spray(new BoxGeometry(0.68, 1.78, 0.08), new MeshBasicMaterial(), 'paper')
  private puff = new Spray(new SphereGeometry(1, 8, 6), new MeshLambertMaterial(), 'smoke')
  private stars = new Spray(sparkle(), new MeshBasicMaterial({ side: DoubleSide }), 'star')
  private halo = new Mesh(new RingGeometry(0.9, 1, 64), new MeshBasicMaterial({
    color: 0xffec95, transparent: true, side: DoubleSide, depthWrite: false,
  }))
  private ringAge = 10
  private ringScale = 1
  private eruption = counters.flatMap((c, i) => [0, 1].map(j => {
    const item = makeDish(c.dish, true)
    item.visible = false
    this.group.add(item)
    const angle = TAU * (i * 2 + j) / (counters.length * 2)
    return { item, direction: new Vector3(4.6 * Math.cos(angle), 4.6 + (i + 2 * j) % 4, 4.6 * Math.sin(angle)) }
  }))
  private popCenter = new Vector3()
  private popAge = 5

  constructor() {
    this.halo.rotation.x = -Math.PI / 2
    this.halo.visible = false
    this.group.add(this.paper.mesh, this.puff.mesh, this.stars.mesh, this.halo)
  }

  clear() {
    this.paper.clear()
    this.puff.clear()
    this.stars.clear()
    this.popAge = this.ringAge = 5
    this.halo.visible = false
    for (const { item } of this.eruption) item.visible = false
  }

  ring(p: Vector3, r: number, color: number) {
    this.halo.position.copy(p)
    this.halo.position.y = 0.036
    this.halo.material.color.setHex(color)
    this.ringAge = 0
    this.ringScale = r
  }

  feast(p: Vector3, perfect: boolean, cleared: boolean) {
    this.stars.scatter(p, perfect ? 16 : 7, golds, perfect ? 3.65 : 2.9, perfect ? 0.18 : 0.11, 0.64, 11)
    this.puff.scatter(p, 16, [0xf79516, 0xffd888, 0xfff3b6], 2.2, 0.066, 0.47, 12)
    if (perfect || cleared) {
      this.ring(p, 2.4, 0xffda0a)
      this.paper.scatter(p, cleared ? 46 : 19, cleared ? confetti : golds, 3.7, 0.11, 1.05, 11)
    }
  }

  crunch(p: Vector3, dish: Dish, power: number, special: boolean, yaw: number) {
    const force = .71 + power * .27
    this.stars.fan(p, yaw, Math.ceil(9 * power), golds, force, .16)
    this.puff.fan(p, yaw, 20, crumbs[dish], force, .076)
    this.paper.fan(p, yaw, special ? 42 : Math.ceil(14 * power), special ? confetti : crumbs[dish], force, .091)
  }

  sick(p: Vector3, direction: Vector3) {
    this.puff.scatter(p, 8, greens, 1.26, 0.102, 0.68, 11.5, direction)
  }

  dust(p: Vector3) {
    this.puff.scatter(p, 5, [0xfff3cc, 0xffebc6], 0.88, 0.19, 0.34, -0.5)
  }

  twinkle(p: Vector3) {
    this.stars.scatter(p, 1, [0xffee70], 0.67, 0.091, 0.48, -2.8)
  }

  hit(p: Vector3, dodged = false) {
    this.stars.scatter(p, 14, dodged ? golds : [0xfd564e, 0xffd363], 3.2, 0.21, 0.53, 10)
    this.puff.scatter(p, 9, [0xffecd4, 0xffedd5], 1.8, 0.22, 0.37, 5)
  }

  poof(p: Vector3) {
    this.puff.scatter(p, 30, [0xffeee5, 0xfff7e9], 2.43, 0.39, 0.56, 2.2)
    this.stars.scatter(p, 8, [0xff5816, 0xffdb41], 1.74, 0.16, 0.97, 4.4)
  }

  burst(p: Vector3) {
    this.popAge = 0
    this.popCenter.copy(p)
    this.ring(p, 6, 0xfff8d9)
    this.paper.scatter(p, 260, confetti, 6.8, 0.16, 2.25, 9.1)
    this.stars.scatter(p, 64, golds, 8.55, 0.31, 1.29, 11.6)
    this.puff.scatter(p, 40, [0xffefd1, 0xffcd4d, 0xffb511], 4.7, 0.78, 0.59, 11)
  }

  update(dt: number, yaw: number) {
    this.stars.update(dt, yaw)
    this.puff.update(dt, yaw)
    this.paper.update(dt, yaw)
    this.ringAge += dt
    const t = clamp(this.ringAge / 0.44)
    this.halo.visible = t < 1
    this.halo.scale.setScalar((1 - (1 - t) ** 3) * this.ringScale)
    this.halo.material.opacity = (1 - t) ** 1.5
    if (this.popAge < 1.66) {
      this.popAge += dt
      for (const { item, direction } of this.eruption) {
        const age = this.popAge
        item.position.copy(this.popCenter).addScaledVector(direction, age)
        item.position.y -= 5.5 * age * age
        item.rotation.set(age * direction.y, age * 4, -age * direction.x)
        item.scale.setScalar(0.82 * clamp((1.5 - age) * 2.6))
        item.visible = age < 1.5 && item.position.y > 0.08
      }
    }
  }
}
