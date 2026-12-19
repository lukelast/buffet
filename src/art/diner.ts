import {
  AdditiveBlending, Color, DirectionalLight, Fog, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshPhongMaterial, PlaneGeometry, Scene, Sprite,
  SpriteMaterial, type PerspectiveCamera,
} from 'three'
import { counters } from '../game/map'
import {
  Model, brass, butter, cherry, cream, deep, mount, paint, panel, porcelain, quad,
  star, teal, wine, wood,
} from './kit'
import { heavy, menuBoard, neon, poster, skyWindow } from './signs'

function floor() {
  const tiles = paint(2048, 2048, c => {
    c.translate(1024, 1024)
    c.scale(64, 64)
    c.save()
    c.rotate(Math.PI / 4)
    for (let i = -22; i < 22; i++) {
      for (let j = -22; j < 22; j++) {
        const x = i * 1.16
        const z = j * 1.16
        c.fillStyle = (i + j) % 2 ? '#f0b279' : '#ffe3ad'
        c.fillRect(x - 0.01, z - 0.01, 1.18, 1.18)
        c.lineWidth = 0.018
        c.strokeStyle = '#ae56445c'
        c.strokeRect(x, z, 1.16, 1.16)
        c.strokeStyle = '#ffffe95c'
        c.strokeRect(x + 0.025, z + 0.025, 1.11, 1.11)
      }
    }
    c.restore()
    for (const [pad, color] of [[0.2, '#be6437'], [0.32, '#fff3be'], [0.44, '#087c76']] as const) {
      c.lineWidth = 0.11
      c.strokeStyle = color
      c.strokeRect(-12 + pad, -9.75 + pad, 24 - pad * 2, 19.5 - pad * 2)
    }
    // Baked ambient contact under the counters and the wall fixtures.
    for (const { x, z } of counters) {
      c.shadowColor = '#57223bce'
      for (const blur of [20, 64]) {
        c.shadowBlur = blur
        quad(c, x - 1.8, z - 0.77, 3.6, 1.54, 0.39, '#60313a')
      }
    }
    c.shadowBlur = 0
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, side)
      const edge = c.createLinearGradient(9.4, 0, 12.5, 0)
      edge.addColorStop(0, '#70243800')
      edge.addColorStop(1, '#7024388f')
      c.fillStyle = edge
      c.fillRect(9.4, -16, 7, 32)
      c.rotate(Math.PI / 2)
      c.translate(-2.2, 0)
      c.fillStyle = c.createLinearGradient(9.4, 0, 12.5, 0)
      c.fillStyle.addColorStop(0, '#70243800')
      c.fillStyle.addColorStop(1, '#7024388f')
      c.fillRect(9.4, -16, 7, 32)
      c.restore()
    }
    c.save()
    c.globalAlpha = 0.64
    for (const r of [1.82, 1.64]) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.lineWidth = r > 1.7 ? 0.085 : 0.04
      c.strokeStyle = '#ad4929'
      c.stroke()
    }
    for (const side of [-1, 1]) {
      star(c, side * 1.14, 0, 0.25, '#ad4929')
      c.save()
      c.rotate(side * Math.PI / 5)
      quad(c, -0.08, -0.72, 0.16, 2.07, 0.08, '#ad4929')
      if (side > 0) {
        quad(c, -0.28, -1.32, 0.56, 0.81, 0.28, '#ad4929')
      } else {
        quad(c, -0.24, -0.91, 0.48, 0.4, 0.16, '#ad4929')
        for (const x of [-0.24, -0.04, 0.16]) quad(c, x, -1.32, 0.08, 0.59, 0.04, '#ad4929')
      }
      c.restore()
    }
    c.restore()
  })
  const ground = new Mesh(new PlaneGeometry(32, 32), new MeshPhongMaterial({
    map: tiles, specular: 0x271e13, shininess: 20,
  }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  return ground
}

function booth() {
  const m = new Model()
  for (const sign of [-1, 1]) {
    const x = sign * 1.54
    m.block(wood, x, 0.23, 0, 1.08, 0.46, 2.21, 0.095)
    m.block(wine, x + sign * 0.43, 0.92, 0, 0.39, 1.66, 2.31, 0.18)
    for (let i = -3; i <= 3; i++) m.block(cherry, x + sign * 0.28, 1.1, i * 0.315, 0.29, 1.22, 0.345, 0.135)
    m.block(cream, x + sign * 0.4, 1.69, 0, 0.095, 0.05, 2.27, 0.018)
    m.block(cherry, x - sign * 0.14, 0.54, 0, 1.01, 0.27, 2.19, 0.11)
    m.block(cream, x - sign * 0.14, 0.51, 0, 1.015, 0.04, 2.21, 0.019)
    m.block(brass, x, 0.18, 1.116, 0.94, 0.09, 0.03)
  }
  m.disk(deep, 0, 0.08, 0, 0.45, 0.15, 0.39)
  m.disk(brass, 0, 0.48, 0, 0.095, 0.89)
  m.block(brass, 0, 0.91, 0, 1.32, 0.16, 2.08, 0.065)
  m.block(cream, 0, 0.99, 0, 1.36, 0.095, 2.1, 0.043)
  // Squeeze bottles, napkin holder and folded napkins.
  for (const sign of [-1, 1]) {
    const color = sign > 0 ? cherry : 0xffad0c
    m.disk(color, sign * 0.13, 1.22, -0.36, 0.106, 0.365, 0.084)
    m.disk(porcelain, sign * 0.13, 1.43, -0.36, 0.092, 0.055)
    m.disk(color, sign * 0.13, 1.49, -0.36, 0.04, 0.1, 0.015)
  }
  m.block(teal, 0, 1.19, 0.05, 0.43, 0.34, 0.25, 0.07)
  m.block(porcelain, 0, 1.39, 0.05, 0.32, 0.17, 0.07, 0.025, 0.17)
  return m.build()
}

function lamp() {
  const lamp = new Group()
  const metal = new Model()
  metal.disk(deep, 0, 1.46, 0, 0.024, 2.9)
  metal.disk(brass, 0, 0.37, 0, 0.115, 0.3)
  metal.ball(cherry, 0, 0.035, 0, 0.51, 0.35, 0.51)
  metal.disk(wine, 0, 0.075, 0, 0.535, 0.15, 0.46)
  metal.disk(butter, 0, -0.019, 0, 0.55, 0.069)
  const shade = metal.build()
  shade.castShadow = false
  lamp.add(shade)
  const bulb = new Model()
  bulb.ball(porcelain, 0, -0.061, 0, 0.486, 0.17, 0.486)
  const glow = new Mesh(bulb.build().geometry, new MeshBasicMaterial({ color: 0xfff6b1 }))
  lamp.add(glow)
  const bloom = new Sprite(new SpriteMaterial({
    map: paint(96, 96, c => {
      const halo = c.createRadialGradient(48, 48, 3, 48, 48, 48)
      halo.addColorStop(0, '#ffb932df')
      halo.addColorStop(0.45, '#ff8c211f')
      halo.addColorStop(1, '#ff9a2900')
      c.fillStyle = halo
      c.fillRect(0, 0, 96, 96)
    }),
    transparent: true, blending: AdditiveBlending, depthWrite: false,
  }))
  bloom.scale.set(2.4, 1.8, 1)
  bloom.position.y = -0.24
  lamp.add(bloom)
  return lamp
}

function wall(length: number) {
  const g = new Group()
  const m = new Model()
  m.block(0xffc57b, 0, 3.6, -0.25, length, 7.2, 0.49)
  m.block(0x017879, 0, 0.9, 0.07, length, 1.81, 0.18)
  for (let i = -length / 2; i < length / 2; i += 0.48) m.block(teal, i, 0.91, 0.168, 0.44, 1.53, 0.05, 0.02)
  for (const y of [0.12, 1.69, 5.94]) {
    m.block(wood, 0, y, 0.16, length, 0.21, 0.18)
    m.block(butter, 0, y + 0.09, 0.24, length, 0.05, 0.13)
  }
  m.block(cherry, 0, 6.6, 0.2, length, 1.1, 0.43)
  for (const y of [6.14, 6.37, 6.6]) m.block(cream, 0, y, 0.43, length, 0.075, 0.12)
  const base = m.build(false)
  base.castShadow = false
  g.add(base)
  return g
}

function awning(m: Model, x: number, y: number, z: number, count: number, size: number) {
  for (let i = 0; i < count; i++) {
    const dx = x + (i - (count - 1) / 2) * size
    const color = i % 2 ? cream : cherry
    m.block(color, dx, y, z, size + 0.002, 0.095, 1.05, 0.025, 0, 0.38)
    m.block(color, dx, y - 0.26, z + 0.47, size, 0.2, 0.09)
    m.ball(color, dx, y - 0.35, z + 0.47, size / 2, 0.18, 0.046)
  }
}

function windowWall(right = false) {
  const group = wall(26)
  const m = new Model()
  const seating = booth()
  const windows = [0, 1, 2].map(i => panel(skyWindow(i), 4.08, 3.26, true))
  for (let i = -2; i <= 2; i++) {
    if (right && i === -2) continue
    const x = 4.95 * i
    m.block(wood, x, 3.66, 0.091, 4.38, 3.68, 0.25, 0.1)
    m.block(cream, x, 3.66, 0.24, 4.26, 3.48, 0.11, 0.04)
    mount(group, windows[Math.abs(i)]!.clone(), x, 3.66, 0.305)
    m.block(cream, x, 3.66, 0.335, 0.094, 3.4, 0.11)
    m.block(cream, x, 4.55, 0.336, 4.23, 0.072, 0.11)
    m.block(cream, x, 1.94, 0.39, 4.46, 0.16, 0.38, 0.06)
    awning(m, x, 5.39, 0.61, 9, 0.497)
    mount(group, seating.clone(), x, 0, 1.53)
  }
  group.add(m.build())
  return group
}

function kitchen() {
  const group = wall(29)
  const m = new Model()
  m.block(deep, 0, 2.45, 0.28, 18, 4.91, 0.55)
  const tiles = paint(1024, 256, c => {
    for (let j = 0; j < 15; j++) for (let i = -1; i < 27; i++) {
      quad(c, i * 40 + j % 2 * 20, j * 18, 39, 17, 2, (i + j) % 3 === 0 ? '#168884' : '#16807e')
    }
  })
  mount(group, panel(tiles, 17.9, 4.31), 0, 2.28, 0.57)
  m.block(0x8d1d34, 0, 0.53, 2.72, 18, 1.08, 1.25, 0.12)
  for (let i = -22; i <= 22; i++) m.block(cherry, i * 0.39, 0.53, 3.32, 0.36, 0.95, 0.14, 0.06)
  m.block(cream, 0, 1.13, 2.76, 18.2, 0.24, 1.59, 0.1)
  m.block(brass, 0, 1.12, 3.56, 18, 0.072, 0.045)
  m.block(brass, 0, 0.19, 3.4, 17.96, 0.09, 0.067)
  for (const side of [-1, 1]) {
    m.block(wood, side * 9, 2.55, 1.74, 0.34, 5.11, 2.93, 0.085)
    m.block(butter, side * 9, 2.53, 3.2, 0.113, 4.9, 0.11)
    m.block(wood, side * 6.33, 3.48, 0.7, 4.22, 2.75, 0.19, 0.065)
    mount(group, panel(menuBoard(side > 0), 4.04, 2.56), side * 6.33, 3.48, 0.815)
    for (const row of [1.9, 2.89]) {
      m.block(wood, side * 1.92, row, 0.93, 3.76, 0.116, 0.81)
      m.block(butter, side * 1.92, row + 0.062, 1.34, 3.76, 0.06, 0.055)
      for (let i = 0; i < 5; i++) {
        const x = side * (0.47 + 0.68 * i)
        const color = [porcelain, 0xff9841, cream, cherry, 0x9cf2cf][(i + Math.round(row)) % 5]!
        m.disk(color, x, row + 0.27, 1, 0.227, 0.42)
        m.disk(brass, x, row + 0.51, 1, 0.244, 0.087)
        m.ball(wood, x, row + 0.59, 1, 0.065)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = side * (1.3 + i * 2.38)
      m.disk(brass, x, 1.29, 2.92, 0.72, 0.10)
      m.ball(0xc1d2d5, x, 1.35, 2.92, 0.65, 0.45, 0.65)
      m.ball(brass, x, 1.86, 2.92, 0.095)
    }
    for (const x of [7.45, 8.21]) for (let i = 0; i < 5; i++) {
      m.disk(porcelain, side * x, 1.3 + i * 0.074, 2.81, 0.31, 0.067, 0.37)
    }
    if (side < 0) {
      m.block(wood, side * 11.27, 3.47, 0.11, 2.53, 3.42, 0.22, 0.09)
      mount(group, panel(poster(true), 2.32, 3.22), side * 11.27, 3.47, 0.235)
    }
  }
  awning(m, 0, 4.84, 3.03, 35, 0.54)
  m.block(wine, 0, 5.38, 1.75, 18.9, 0.95, 3.08, 0.14)
  m.block(deep, 0, 5.42, 3.52, 7.25, 1.84, 0.36, 0.16)
  m.block(brass, 0, 5.42, 3.56, 7.42, 1.99, 0.16, 0.075)
  for (let i = -15; i <= 15; i++) if (Math.abs(i) > 6) {
    m.ball(0xffed89, i * 0.585, 5.39, 3.3, 0.123)
  }
  mount(group, panel(neon('All You Can Eat', 119), 7.15, 2.14, true), 0, 5.42, 3.74)
  group.add(m.build())
  return group
}

function entrance() {
  const group = wall(29)
  const m = new Model()
  const seating = booth()
  for (const side of [-1, 1]) {
    const x = side * 1.04
    m.block(deep, x, 2.08, 0.42, 2.07, 4.14, 0.46, 0.12)
    m.block(teal, x, 2, 0.66, 1.92, 3.94, 0.09)
    m.block(cream, x, 2.6, 0.75, 1.64, 2.28, 0.12, 0.06)
    mount(group, panel(skyWindow(side), 1.46, 2.11, true), x, 2.6, 0.82)
    m.block(butter, side * 0.23, 1.5, 0.91, 0.1, 0.83, 0.1, 0.049)
    m.block(wood, 6.27 * side, 3.37, 0.21, 2.46, 3.42, 0.28, 0.09)
    mount(group, panel(poster(side > 0), 2.3, 3.23), 6.27 * side, 3.37, 0.373)
    mount(group, seating.clone(), side * 5.6, 0, 1.6)
    // A compact two-seater leaves clearance for the window booth around the corner.
    mount(group, seating.clone(), side * 9.84, 0, 1.6).scale.x = 0.84
  }
  m.block(wine, 0, 4.96, 0.34, 6.11, 1.52, 0.64, 0.25)
  mount(group, panel(neon('Open 24/7', 145), 5.89, 1.86, true), 0, 4.96, 0.68)
  const mat = paint(512, 256, c => {
    quad(c, 0, 0, 512, 256, 20, '#9c1d24')
    quad(c, 10, 10, 492, 236, 14, '#ffa750')
    quad(c, 15, 15, 482, 226, 9, '#e03732')
    c.font = '76px ' + heavy
    c.textAlign = 'center'
    c.fillStyle = '#ffdfa0'
    c.fillText('WELCOME', 256, 156)
  })
  const rug = panel(mat, 4.4, 2.2)
  rug.position.set(0, 0.009, 1.86)
  rug.rotation.x = -Math.PI / 2
  group.add(m.build(), rug)
  return group
}

export class Diner {
  readonly scene = new Scene()
  private back = kitchen()
  private front = entrance()
  private left = windowWall()
  private right = windowWall(true)
  private lamps: Group[] = []

  constructor() {
    const { scene } = this
    scene.background = new Color(0xffc68c)
    scene.fog = new Fog(0xffdfa0, 12, 49)
    scene.add(floor())
    this.back.position.z = -13.12
    this.front.position.z = 12.48
    this.front.rotation.y = Math.PI
    this.left.position.x = -14.49
    this.left.rotation.y = Math.PI / 2
    this.right.position.x = 14.49
    this.right.rotation.y = -Math.PI / 2
    scene.add(this.back, this.front, this.left, this.right)
    const pendant = lamp()
    for (const side of [-1, 1]) {
      for (const x of [-9.8, -4.85, 4.85, 9.8]) {
        if (x === 9.8 && side === -1) continue
        const light = pendant.clone()
        light.position.set(x, 4.75, side * 8.82)
        scene.add(light)
        this.lamps.push(light)
      }
    }
    const ceiling = new Model()
    ceiling.block(cream, 0, 7.27, 0, 31, 0.3, 28)
    for (let i = -3; i <= 3; i++) {
      ceiling.block(wood, i * 4.5, 7, 0, 0.21, 0.38, 28)
      ceiling.block(cream, i * 4.5, 6.81, 0, 0.13, 0.05, 28)
    }
    const top = ceiling.build(false)
    top.castShadow = false
    scene.add(top)
    const sun = new DirectionalLight(0xffefd7, 2.05)
    sun.position.set(-9, 17, 8)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -17, right: 17, bottom: -17, top: 17, near: 1, far: 47 })
    sun.shadow.normalBias = 0.026
    sun.shadow.bias = -0.00018
    sun.shadow.radius = 2.2
    const rim = new DirectionalLight(0xffdea3, 1.18)
    rim.position.set(2, 3, -6)
    scene.add(sun, rim, new HemisphereLight(0xfff5ef, 0xffc9b4, 1.7))
  }

  update(camera: PerspectiveCamera) {
    const { x, z } = camera.position
    for (const light of this.lamps) {
      const distance = Math.hypot(light.position.x - x, light.position.z - z)
      const scale = Math.min(1, Math.max(0, (distance - 4.9) * 0.42))
      light.position.y = 4.75 + (1 - scale) * 2.5
      light.visible = scale > 0.08
    }
  }
}
