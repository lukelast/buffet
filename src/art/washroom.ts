import { Group, Mesh, MeshBasicMaterial, SphereGeometry, CylinderGeometry, MeshPhongMaterial, PlaneGeometry } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { bathroom, clamp, sink, distance } from '../game/map'
import { washTime, type Round } from '../game/round'
import { Model, brass, butter, cream, mount, paint, panel, porcelain, quad, star, teal } from './kit'
import { heavy } from './signs'

const navy = 0x153656
const blue = 0x1299bb
const mint = 0x54e8cb
const chrome = 0x9ab8c8
const tile = (w: number, h: number, floor = false) => {
  const cols = Math.round(w * 2.6)
  const rows = Math.round(h * 2.6)
  const art = paint(cols * 64, rows * 64, c => {
    c.fillStyle = floor ? '#4cb3bf' : '#44899b'
    c.fillRect(0, 0, cols * 64, rows * 64)
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * 64
      const y = j * 64
      const color = floor ? (i + j) % 2 ? '#7edfe3' : '#d7fbf0'
        : j === rows - 6 ? '#fff2c5' : j > rows - 6 ? (i + j) % 2 ? '#18b5b4' : '#15a7ae' : '#b6e9e9'
      quad(c, x + 1, y + 1, 62, 62, 5, color)
      quad(c, x + 5, y + 4, 52, 3, 2, '#ffffff65')
    }
  })
  return panel(art, w, h)
}

function makeRoom() {
  const room = new Group()
  const m = new Model()
  const x = sink.x
  const wall = -12.76
  const face = sink.z
  const floor = mount(room, tile(4.96, 5.49, true), 11.72, 0.014, -9.97)
  floor.rotation.x = -Math.PI / 2
  floor.material.transparent = false
  mount(room, tile(4.96, 6), 11.72, 3, wall)
  mount(room, tile(5.47, 6), 14.16, 3, -10, -Math.PI / 2)
  mount(room, tile(3.12, 5), bathroom.left, 2.5, -11.19, Math.PI / 2)
  for (const y of [0.13, 1.91, 4.94]) {
    m.block(navy, 11.71, y, wall + 0.04, 4.96, 0.12, 0.075)
    m.block(navy, 14.12, y, -10, 0.075, 0.12, 5.45)
    m.block(navy, 9.27, y, -11.19, 0.075, 0.12, 3.13)
  }

  // Stall, latch and door sign.
  const door = 13.19
  m.block(navy, door, 1.72, -12.2, 1.83, 3.52, 1.01, 0.09)
  m.block(teal, door, 1.83, -11.65, 1.64, 3.14, 0.105, 0.06)
  m.block(0x04899c, door, 1.77, -11.59, 1.41, 2.81, 0.09, 0.045)
  for (const y of [0.55, 2.85]) m.block(chrome, door + 0.77, y, -11.55, 0.095, 0.29, 0.09, 0.035)
  m.disk(brass, door - 0.51, 1.35, -11.47, 0.121, 0.11, 0.121, Math.PI / 2)
  m.ball(butter, door - 0.51, 1.35, -11.37, 0.092)
  const wc = paint(192, 192, c => {
    quad(c, 0, 0, 192, 192, 96, '#fff8dc')
    quad(c, 9, 9, 174, 174, 87, '#124770')
    c.textAlign = 'center'
    c.fillStyle = '#fff5da'
    c.font = '82px ' + heavy
    c.fillText('WC', 96, 124)
  })
  mount(room, panel(wc, 0.75, 0.75), door, 2.4, -11.528)

  // Porcelain sink, recessed basin, mixer, soap dispenser and towel.
  m.block(blue, x, 0.5, -12.32, 2.37, 1.01, 0.79, 0.08)
  for (const s of [-1, 1]) {
    m.block(teal, x + s * 0.57, 0.55, -11.9, 1.09, 0.73, 0.07, 0.035)
    m.block(butter, x + s * 0.19, 0.71, -11.83, 0.22, 0.052, 0.081, 0.025)
  }
  m.block(navy, x, 0.985, -12.21, 2.59, 0.17, 0.99, 0.07)
  m.block(porcelain, x, 1.1, -12.19, 2.68, 0.19, 1.06, 0.082)
  m.ball(0xb1d9df, x, 1.19, face - 0.27, 0.6, 0.017, 0.32)
  m.ball(0x6dabb9, x, 1.204, face - 0.27, 0.48, 0.01, 0.26)
  m.disk(chrome, x, 1.405, face - 0.68, 0.084, 0.48)
  m.block(0xd4e9fa, x, 1.62, face - 0.395, 0.157, 0.144, 0.698, 0.066)
  m.disk(navy, x, 1.55, face - 0.117, 0.069, 0.13)
  for (const s of [-1, 1]) {
    m.disk(chrome, x + s * 0.29, 1.26, face - 0.664, 0.097, 0.134)
    m.disk(s === -1 ? 0xff464f : 0x25b4ff, x + s * 0.29, 1.34, face - 0.664, 0.081, 0.051)
  }
  m.block(0xff6994, x + 0.876, 1.369, -12.14, 0.238, 0.38, 0.257, 0.07)
  m.disk(porcelain, x + 0.876, 1.594, -12.14, 0.068, 0.118)
  m.block(navy, x + 0.824, 1.676, -12.14, 0.225, 0.065, 0.064, 0.028)
  for (let i = 0; i < 2; i++) m.block(i ? cream : mint, x - 0.901, 1.248 + 0.119 * i, -12.18, 0.46, 0.128, 0.6, 0.06)

  m.block(brass, x, 2.42, wall + 0.16, 1.96, 2.30, 0.19, 0.092)
  m.block(cream, x, 2.42, wall + 0.214, 1.89, 2.23, 0.145, 0.072)
  const mirror = paint(332, 380, c => {
    const fill = c.createLinearGradient(0, 0, 0, 380)
    fill.addColorStop(0, '#72c6e8')
    fill.addColorStop(1, '#e0ffff')
    c.fillStyle = fill
    c.fillRect(0, 0, 332, 380)
    c.rotate(0.56)
    for (const i of [135, 221, 383]) {
      c.fillStyle = '#ffffff70'
      c.fillRect(i, -300, i === 135 ? 61 : 22, 800)
    }
    star(c, 298, -49, 31, 'white')
    star(c, 334, -16, 16, 'white')
  })
  const glass = mount(room, panel(mirror, 1.76, 2.11, true), x, 2.42, wall + 0.319)
  glass.material.depthWrite = false
  const reflection = new Reflector(new PlaneGeometry(1.76, 2.11), {
    color: 0xbcc9d4, textureWidth: 896, textureHeight: 768, multisample: 0, clipBias: 0.003,
  })
  mount(room, reflection, x, 2.42, wall + 0.301)
  for (const s of [-1, 1]) {
    m.block(brass, x + 1.108 * s, 2.79, wall + 0.16, 0.11, 0.63, 0.22, 0.044)
    m.ball(0xffffda, x + 1.108 * s, 2.82, wall + 0.34, 0.145, 0.24, 0.146)
  }
  const sign = paint(1024, 224, c => {
    quad(c, 0, 0, 1024, 224, 110, '#123053')
    quad(c, 12, 12, 1000, 200, 99, '#fff7d8')
    quad(c, 23, 23, 978, 178, 89, '#03889c')
    c.font = '137px ' + heavy
    c.fillStyle = '#fffbdd'
    c.fillText('BATHROOM', 70, 158, 659)
    quad(c, 771, 32, 197, 160, 80, '#ffcf28')
    c.fillStyle = '#143458'
    c.font = '114px ' + heavy
    c.fillText('2×', 807, 151, 141)
  })
  mount(room, panel(sign, 4.54, 0.993, true), 11.68, 4.21, -11.48)
  const rug = paint(512, 320, c => {
    quad(c, 0, 0, 512, 320, 61, '#123a5a')
    quad(c, 10, 10, 492, 300, 54, '#fff7d9')
    quad(c, 18, 18, 476, 284, 47, '#0d99bf')
    c.fillStyle = '#ecffff'
    c.font = '112px ' + heavy
    c.textAlign = 'center'
    c.fillText('WASH', 256, 147)
    c.fillStyle = '#ffe356'
    c.font = '128px ' + heavy
    c.fillText('2×', 256, 266)
    for (const s of [-1, 1]) star(c, 256 + s * 143, 219, 32, '#fff9db')
  })
  mount(room, panel(rug, 2.55, 1.6), x, 0.031, -10.27).rotation.x = -Math.PI / 2
  room.add(m.build())
  return { room, glass, reflection }
}

export class Washroom {
  private fixtures = makeRoom()
  readonly group = this.fixtures.room
  private stream = new Mesh(new CylinderGeometry(0.057, 0.083, 0.42, 12),
    new MeshBasicMaterial({ color: 0x80ebff, transparent: true, opacity: 0.88 }))
  private bubbles = new Group()
  constructor() {
    const bubble = new Mesh(new SphereGeometry(1, 12, 9), new MeshPhongMaterial({
      color: 0x88efff, shininess: 49, specular: 0xffffff, transparent: true, opacity: 0.73, depthWrite: false,
    }))
    const spot = new Mesh(new SphereGeometry(0.27, 8, 6), new MeshBasicMaterial({ color: 0xffffff }))
    spot.position.set(-0.46, 0.55, 0.66)
    bubble.add(spot)
    for (let i = 0; i < 19; i++) this.bubbles.add(bubble.clone())
    this.stream.position.set(sink.x, 1.34, sink.z - 0.107)
    this.group.add(this.bubbles, this.stream)
    this.bubbles.visible = this.stream.visible = false
  }

  update(game: Round) {
    // The enamel shine takes over at a distance, avoiding a second scene pass.
    const proximity = clamp((6.3 - distance(game.player, sink)) * 0.62)
    this.fixtures.reflection.visible = proximity > 0
    this.fixtures.glass.material.opacity = 1 - 0.86 * proximity
    const washing = game.washing > 0
    this.stream.visible = washing
    this.bubbles.visible = !game.outcome && (washing || game.boost > 0)
    if (!this.bubbles.visible) return
    const { x, z } = game.player
    this.bubbles.children.forEach((b, i) => {
      b.visible = washing || i < 6
      if (!b.visible) return
      const t = (game.time * (washing ? 1.13 : 0.86) + i * 0.313) % 1
      const theta = i * 2.4 + t * 1.2
      const r = washing ? 0.25 + t * 0.83 : game.radius + 0.19
      b.position.set((washing ? sink.x : x) + Math.sin(theta) * r,
        washing ? 1.08 + t * 1.67 : t * 1.42, (washing ? sink.z + 0.26 : z) + r * Math.cos(theta))
      const grow = washing ? clamp((washTime - game.washing) * 5) : 0.69
      b.scale.setScalar((0.08 + (i % 4) * 0.019) * grow * Math.sin(Math.PI * t))
    })
  }
}
