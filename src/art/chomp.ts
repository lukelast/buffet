import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  Sprite, SpriteMaterial, Vector3, type Texture,
} from 'three'
import type { Dish } from '../food'
import { clamp } from '../game/map'
import { paint, star } from './kit'

const tau = Math.PI * 2
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3
const tip = new Vector3()
const prev = new Vector3()
const across = new Vector3()

// The two ribbons follow the actual toss in world space. Sample the curve,
// rather than the last few rendered frames, to keep the tail length consistent.
class Ribbon {
  private points = new Float32BufferAttribute(new Float32Array(21 * 6), 3)
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>

  constructor() {
    const geometry = new BufferGeometry()
    const indices = []
    geometry.setAttribute('position', this.points)
    for (let i = 0; i < 40; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 2, i + 3)
    geometry.setIndex(indices)
    this.mesh = new Mesh(geometry, new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  draw(points: Vector3[], direction: Vector3, size: number, offset: number, opacity: number, color: number) {
    this.mesh.visible = opacity > 0
    if (!this.mesh.visible) return
    this.mesh.material.color.setHex(color)
    this.mesh.material.opacity = opacity
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!
      prev.subVectors(points[Math.min(20, i + 1)]!, points[Math.max(0, i - 1)]!)
      across.crossVectors(prev, direction).normalize()
      const taper = Math.sin(i / 20 * Math.PI * .69)
      for (let edge = 0; edge < 2; edge++) {
        tip.copy(p).addScaledVector(across, (offset + (edge * 2 - 1) * size) * taper)
        this.points.setXYZ(i * 2 + edge, tip.x, tip.y, tip.z)
      }
    }
    this.points.needsUpdate = true
  }
}

function sprite(map: Texture, order: number) {
  const item = new Sprite(new SpriteMaterial({ map, depthWrite: false, transparent: true }))
  item.renderOrder = order
  item.visible = false
  return item
}

// Paint once. Each impact independently animates the rays, the liquid silhouette,
// and its detached drops. Depth testing keeps the character in front of the splash.
function rays() {
  return paint(768, 768, c => {
    c.translate(384, 384)
    const halo = c.createRadialGradient(0, 0, 54, 0, 0, 362)
    halo.addColorStop(0, '#ffed6b')
    halo.addColorStop(.6, '#ffb30062')
    halo.addColorStop(1, '#ffbb0000')
    c.fillStyle = halo
    c.fillRect(-384, -384, 768, 768)
    for (let i = 0; i < 26; i++) {
      c.rotate(tau / 26)
      const r = 258 + i * 53 % 117
      c.fillStyle = i % 3 === 0 ? '#ffcb20' : '#fffbd6'
      c.beginPath()
      c.moveTo(93, -17)
      c.lineTo(r, 0)
      c.lineTo(93, 15)
      c.fill()
    }
    fadeBase(c)
  })
}

function sauce() {
  return paint(768, 768, c => {
    c.translate(384, 384)
    // Join the rounded tips with a concave arc instead of overlapping spikes.
    const count = 16
    const step = tau / count
    const baseX = 152 * Math.cos(step / 2)
    const baseY = 152 * Math.sin(step / 2)
    c.beginPath()
    c.moveTo(baseX, -baseY)
    for (let i = 0; i < count; i++) {
      const len = 220 + (i * 77) % 124
      const r = 12 + (i * 11) % 15
      const curl = i % 2 ? 13 : -13
      c.bezierCurveTo(160, -5, len - 62, curl - r * .32, len, curl - r)
      c.arc(len, curl, r, -Math.PI / 2, Math.PI / 2)
      c.bezierCurveTo(len - 53, curl + r * .3, 160, 5, baseX, baseY)
      c.rotate(step)
    }
    c.closePath()
    const shade = c.createLinearGradient(0, -230, 0, 170)
    shade.addColorStop(0, '#ffffff')
    shade.addColorStop(.5, '#ffefd3')
    shade.addColorStop(1, '#ffa777')
    c.fillStyle = shade
    c.fill()
    c.strokeStyle = '#fff9da'
    c.lineWidth = 6
    c.lineCap = 'round'
    for (let i = 0; i < count; i++) {
      const len = 220 + (i * 77) % 124
      const r = 12 + (i * 11) % 15
      c.beginPath()
      c.arc(len, i % 2 ? 13 : -13, r * .61, -.5 * Math.PI, -.08 * Math.PI)
      c.stroke()
      c.rotate(step)
    }
    fadeBase(c)
  })
}

// Fade the bottom edge before it intersects the floor behind a small avatar.
function fadeBase(c: CanvasRenderingContext2D) {
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'destination-in'
  const fade = c.createLinearGradient(0, 414, 0, 532)
  fade.addColorStop(0, 'white')
  fade.addColorStop(1, 'transparent')
  c.fillStyle = fade
  c.fillRect(0, 0, 768, 768)
}

function glints() {
  return paint(768, 768, c => {
    c.translate(384, 384)
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24)
      const x = 275 + (i * 59) % 74
      if (i % 3 === 0) {
        star(c, x, 0, 28, '#ff971a')
        star(c, x, 0, 23, '#fff9b3')
        star(c, x, 0, 13, 'white')
      } else {
        c.fillStyle = i % 2 ? '#fffad3' : '#ffbc20'
        c.beginPath()
        c.ellipse(x, 0, i % 2 ? 17 : 13, 8, -.22, 0, tau)
        c.fill()
        c.fillStyle = 'white'
        c.beginPath()
        c.arc(x + 4, -3, 3, 0, tau)
        c.fill()
      }
    }
  })
}

const flavors: Record<Dish, number> = {
  cake: 0xff4278, pancakes: 0xff8400, burger: 0xff5b13,
  pizza: 0xff3623, chicken: 0xff7312, sushi: 0x14dabb,
}

export class Chomp {
  readonly group = new Group()
  private path = Array.from({ length: 21 }, () => new Vector3())
  private syrup = new Ribbon()
  private shine = new Ribbon()
  private flash = sprite(rays(), 1)
  private splash = sprite(sauce(), 2)
  private filling = sprite(this.splash.material.map!, 3)
  private flecks = sprite(glints(), 4)
  private layers = [this.flash, this.splash, this.filling, this.flecks]
  private age = 1
  private force = 1
  private side = 1
  private facing = new Vector3()
  private center = new Vector3()
  private right = new Vector3()

  constructor() {
    this.group.add(...this.layers, this.syrup.mesh, this.shine.mesh)
  }

  clear() {
    this.age = 1
    for (const layer of this.layers) layer.visible = false
    this.stopTrail()
  }

  stopTrail() {
    this.syrup.mesh.visible = this.shine.mesh.visible = false
  }

  // Rise beside the face and accelerate into the hands for the last third.
  toss(origin: Vector3, mouth: Vector3, t: number, yaw: number, side: number, mass: number, dish: Dish, trail: boolean) {
    this.right.set(Math.cos(yaw) * side, 0, -Math.sin(yaw) * side)
    this.facing.set(Math.sin(yaw), .42, Math.cos(yaw))
    const reach = clamp(1.28 * innerWidth / innerHeight, .45, 1)
    for (let i = trail ? 0 : 20; i <= 20; i++) {
      const f = Math.max(0, t - (20 - i) * .022)
      const arc = Math.sin(Math.PI * f)
      const curl = Math.sin(Math.PI * f ** 1.65)
      const p = this.path[i]!
      const gather = clamp((f - .51) / .34)
      const catchUp = gather * gather * (3 - 2 * gather)
      const approach = f + (1 - f) * catchUp
      p.lerpVectors(origin, mouth, approach * approach * (3 - 2 * approach))
      p.addScaledVector(this.right, (arc * .76 + curl * .46) * (1 + mass * .22) * reach * (1 - .82 * catchUp))
      p.addScaledVector(this.facing, curl * (.6 - .32 * catchUp))
      p.y += arc * (1.02 + mass * .29) * (1 - easeOut((f - .5) / .49))
    }
    if (trail) {
      const fade = clamp((1 - t) * 5) * clamp((t - .1) * 5)
      this.syrup.draw(this.path, this.facing, .14, 0, fade * .87, flavors[dish])
      this.shine.draw(this.path, this.facing, .036, -.08, fade, 0xfff8bb)
      this.shine.mesh.renderOrder = 1
    }
    return this.path[20]!
  }

  hit(x: number, y: number, z: number, dish: Dish, power: number, side: number, gold: boolean) {
    this.age = 0
    this.force = power
    this.side = side
    this.splash.material.color.setHex(gold ? 0xff9d00 : flavors[dish])
    this.filling.material.color.setHex(gold ? 0xfff55b : dish === 'cake' ? 0xffeed8 : 0xffdf32)
    this.center.set(x, y, z)
  }

  update(dt: number, yaw: number) {
    if (this.age >= .58) return
    this.age += dt
    const t = this.age
    const power = this.force
    const size = 3.5 + power * 1.58
    // Offset along the view vector so the burst silhouettes the feet as well as the head.
    this.facing.set(Math.sin(yaw), .56, Math.cos(yaw))
    for (const layer of this.layers) layer.position.copy(this.center).addScaledVector(this.facing, -.64)
    const show = (layer: Sprite, width: number, height: number, rotation: number, opacity: number) => {
      layer.visible = opacity > 0
      if (!layer.visible) return
      layer.material.rotation = this.side * rotation
      layer.material.opacity = clamp(opacity)
      layer.scale.set(width, height, 1)
    }
    const shock = size * 1.43 * (.22 + .78 * easeOut(t / .26))
    show(this.flash, shock, shock, -.21 + t * .65, (1 - t / .28) * power)
    const liquid = size * (.21 + .79 * easeOut(t / .19))
    const opacity = clamp((.33 - t) / .18) * Math.min(1, .5 + power * .5)
    show(this.splash, liquid, liquid * .77, .05 - t * .52, opacity)
    show(this.filling, liquid * .84, liquid * .63, -.11 + t * .38, opacity)
    const drops = size * 1.29 * easeOut(t / .43)
    this.flecks.position.y = this.splash.position.y + .6 * t - 2.2 * t * t
    show(this.flecks, drops, drops * .83, t * .31, (.58 - t) / .35)
  }
}
