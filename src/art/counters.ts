import { BufferGeometry, Color, Group, Mesh, Sprite, SpriteMaterial, Vector3 } from 'three'
import { type Counter, clamp, counters, counterSize } from '../game/map'
import { drops } from '../game/dessert'
import { goldBonus, plates, type Round } from '../game/round'
import { makeDish, type Dish } from '../food'
import { Model, brass, butter, cream, deep, mount, paint, panel, porcelain, quad, shadow, star } from './kit'
import { heavy } from './signs'

const rotten = new WeakMap<BufferGeometry, BufferGeometry>()

// Keep the original lighting, crumbs and contours. Give the spoiled version a
// separate color buffer so fresh servings in the same frame are unaffected.
export function spoiledDish(dish: Dish, lowDetail = false): Group {
  const item = makeDish(dish, lowDetail)
  const mesh = item.children[0] as Mesh
  const source = mesh.geometry
  let spoiled = rotten.get(source)
  if (!spoiled) {
    const pos = source.getAttribute('position')
    const colors = source.getAttribute('color').clone()
    spoiled = new BufferGeometry()
    spoiled.setIndex(source.index)
    spoiled.setAttribute('position', pos)
    spoiled.setAttribute('normal', source.getAttribute('normal'))
    spoiled.setAttribute('color', colors)
    spoiled.boundingBox = source.boundingBox
    const dark = new Color(0x352743)
    const moss = new Color(0x589629)
    const light = new Color(0xceef68)
    const color = new Color()
    for (let i = 0; i < colors.count; i++) {
      const value = Math.sqrt(.42 * colors.getX(i) + .48 * colors.getY(i) + .1 * colors.getZ(i))
      const spot = Math.sin(pos.getX(i) * 19) * Math.cos(pos.getY(i) * 27 + pos.getZ(i) * 22)
      const t = clamp(value + Math.min(0, spot + .36) * .96)
      color.copy(dark).lerp(moss, clamp(t * 1.8)).lerp(light, clamp((t - .56) * 2.1))
      colors.setXYZ(i, color.r, color.g, color.b)
    }
    rotten.set(source, spoiled)
  }
  mesh.geometry = spoiled
  return item
}

type Notice = 'spoiled' | 'soon' | 'waiting' | 'incoming'
const ink = '#261b33'

function badge(kind: Notice) {
  const map = paint(160, 176, c => {
    const gradient = c.createLinearGradient(0, 20, 0, 134)
    const palette = {
      spoiled: ['#d763ff', '#8520d1'], soon: ['#fff36c', '#ff991b'],
      waiting: ['#686071', '#3b344a'], incoming: ['#0eccc4', '#047571'],
    } as const
    gradient.addColorStop(0, palette[kind][0])
    gradient.addColorStop(1, palette[kind][1])
    c.strokeStyle = ink
    c.lineJoin = c.lineCap = 'round'
    c.fillStyle = gradient
    c.lineWidth = 13
    c.beginPath()
    c.arc(80, 75, 65, 1.88, Math.PI * 2 + 1.26)
    c.lineTo(80, 165)
    c.closePath()
    c.stroke()
    c.fill()
    c.lineWidth = 5
    c.strokeStyle = '#fff7da'
    c.stroke()
    c.fillStyle = '#fff9e7'
    c.strokeStyle = ink
    if (kind === 'spoiled') {
      c.translate(28, 25)
      c.scale(3.25, 3.25)
      const skull = new Path2D('M16 1C-1 1-3 20 7 23l1 6h16l1-6C35 20 33 1 16 1Z')
      c.lineWidth = 2.1
      c.stroke(skull)
      c.fill(skull)
      c.fillStyle = ink
      for (const x of [9.8, 22.2]) {
        c.beginPath()
        c.ellipse(x, 15, 3.7, 4.1, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.fill(new Path2D('M16 18l-2.2 4h4.4Z'))
      c.lineWidth = 1.4
      c.stroke(new Path2D('M13 29v-3M19 29v-3'))
    } else if (kind === 'soon') {
      c.lineWidth = 10
      c.beginPath()
      c.arc(80, 74, 42, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.stroke(new Path2D('M80 48V75L103 88'))
    } else {
      c.translate(20, 8)
      c.scale(2.5, 2.5)
      const toque = new Path2D('M12 27C-4 24 2 3 15 10 18 0 31 0 34 10c13-6 17 16 2 17v13H12Z')
      c.lineWidth = 3
      c.fill(toque)
      c.stroke(toque)
      c.stroke(new Path2D('M13 33h22M20 33l-1-8M28 33l1-8'))
      if (kind === 'waiting') {
        for (const x of [17, 24, 31]) quad(c, x - 2, 44, 4, 4, 2, '#fff7dc')
      } else {
        c.lineWidth = 2
        c.strokeStyle = '#ffe044'
        c.stroke(new Path2D('M16 44l5 4 10-5'))
      }
    }
  })
  return new SpriteMaterial({ map, depthWrite: false, fog: false })
}

function special() {
  const saucer = new Model()
  saucer.disk(0xf69300, 0, -.028, 0, .555, .056, .59)
  saucer.disk(0xffde12, 0, .007, 0, .59, .018)
  saucer.disk(0xfff18b, 0, .018, 0, .56, .01)
  saucer.disk(0xffb100, 0, .025, 0, .51, .01)
  const map = paint(256, 152, c => {
    c.lineJoin = 'round'
    c.strokeStyle = ink
    c.lineWidth = 11
    const fill = c.createLinearGradient(0, 16, 0, 117)
    fill.addColorStop(0, '#fff993')
    fill.addColorStop(.52, '#ffdd25')
    fill.addColorStop(1, '#ff9d00')
    c.fillStyle = fill
    const tag = new Path2D('M46 14 H210 Q242 14 242 46 V84 Q242 116 210 116 H147 L128 138 L109 116 H46 Q14 116 14 84 V46 Q14 14 46 14Z')
    c.stroke(tag)
    c.fill(tag)
    c.strokeStyle = '#fff7ba'
    c.lineWidth = 4
    c.stroke(tag)
    const crown = new Path2D('M32 47 L51 60 L65 35 L78 60 L98 47 L87 88 H43Z')
    c.strokeStyle = ink
    c.lineWidth = 8
    c.stroke(crown)
    c.fillStyle = '#ff8733'
    c.fill(crown)
    star(c, 65, 69, 15, '#fff67c')
    c.font = '74px ' + heavy
    c.fillStyle = ink
    c.textAlign = 'center'
    c.fillText('+' + goldBonus + '%', 163, 90, 116)
  })
  return { saucer: saucer.build(), tag: new SpriteMaterial({ map, depthWrite: false, fog: false }) }
}

function stink() {
  const map = paint(80, 156, c => {
    c.lineCap = 'round'
    const curl = new Path2D('M34 144C78 101 1 95 32 53Q46 33 31 12')
    const color = c.createLinearGradient(0, 8, 0, 152)
    color.addColorStop(0, '#daff8c00')
    color.addColorStop(.38, '#ceff59ee')
    color.addColorStop(.85, '#9dd82aed')
    color.addColorStop(1, '#b6ff6300')
    c.strokeStyle = '#4d802486'
    c.lineWidth = 20
    c.stroke(curl)
    c.strokeStyle = color
    c.lineWidth = 12
    c.stroke(curl)
    quad(c, 51, 49, 19, 19, 10, '#78bf14')
    quad(c, 55, 52, 8, 8, 4, '#eeffb3')
  })
  return new SpriteMaterial({ map, depthWrite: false })
}

function fly() {
  const map = paint(96, 80, c => {
    c.lineWidth = 5
    c.strokeStyle = ink
    c.fillStyle = '#c4ffff'
    for (const side of [-1, 1]) {
      c.beginPath()
      c.ellipse(48 + side * 19, 27, 13, 24, side * .82, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
    quad(c, 25, 33, 46, 40, 20, ink)
    quad(c, 34, 40, 13, 9, 5, '#a386b5')
  })
  return new SpriteMaterial({ map, depthWrite: false })
}

function logo(name: string) {
  return paint(512, 128, c => {
    quad(c, 0, 0, 512, 128, 64, '#85283990')
    quad(c, 3, 0, 506, 120, 60, '#fff4cc')
    quad(c, 12, 9, 488, 102, 51, '#1f3649')
    c.font = '79px ' + heavy
    c.fillStyle = '#fff5da'
    c.textAlign = 'center'
    c.fillText(name.toUpperCase(), 256, 87, 375)
    for (const x of [48, 464]) star(c, x, 61, 24, '#ffbc2c')
  })
}

function buffet(c: Counter) {
  const base = new Model()
  const g = new Group()
  base.slab(deep, 0.1, 3.55, 0.19, 1.55, 0.48)
  base.slab(c.color, 0.54, 3.68, 0.81, 1.63, 0.48, 0.05)
  base.slab(brass, 0.207, 3.72, 0.08, 1.67, 0.48)
  base.slab(cream, 0.303, 3.7, 0.05, 1.65, 0.48, 0.01)
  base.slab(cream, 0.787, 3.7, 0.05, 1.65, 0.48, 0.01)
  base.slab(brass, 0.894, 3.84, 0.116, 1.77, 0.5, 0.027)
  base.slab(cream, 0.994, 3.9, 0.152, 1.82, 0.5, 0.042)
  base.slab(butter, 0.961, 3.91, 0.045, 1.83, 0.5, 0.015)
  const badge = panel(logo(c.name), 2.27, 0.568)
  for (const sign of [-1, 1]) {
    mount(g, badge.clone(), 0, 0.544, 0.825 * sign, sign > 0 ? 0 : Math.PI)
    for (const x of [-1.28, 1.28]) base.ball(butter, x, 0.544, sign * 0.817, 0.064)
  }
  for (let i = -1; i <= 1; i++) {
    plate(base, i * 1.16, plateY)
  }
  g.add(base.build())
  g.position.set(c.x, 0, c.z)
  return g
}

const offsets = [0, -1.16, 1.16]
const sizes = [0.99, 0.91, 0.91]
export const plateY = counterSize.top + 0.113

function plate(base: Model, x: number, y: number) {
  base.disk(0xb96c3e, x, y - .095, 0, .44, .03, .52)
  base.disk(porcelain, x, y - .05, 0, .47, .08, .56)
  base.disk(brass, x, y - .012, 0, .534, .008)
  base.disk(porcelain, x, y - .007, 0, .513, .009)
}

function flyingPlate() {
  const model = new Model()
  plate(model, 0, 0)
  return model.build()
}

function smooth(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

function extraLayer(cake: boolean) {
  const layer = new Model()
  if (cake) {
    layer.block(0xffbf76, 0, 0.05, 0, 0.73, 0.1, 0.55, 0.046)
    layer.block(0xf5385a, 0, 0.1, 0, 0.74, 0.05, 0.56, 0.024)
    layer.block(porcelain, 0, 0.15, 0, 0.75, 0.065, 0.57, 0.032)
  } else {
    layer.disk(0xdb6d20, 0, 0.09, 0, 0.425, 0.18)
    layer.disk(0xffb854, 0, 0.09, 0, 0.438, 0.131)
  }
  return layer.build()
}

function swingOnPlate(swing: Round['swing'], index: number, plate: number) {
  return swing?.index === index && swing.plate === plate && swing.grade !== 'miss'
}

export class ServingLine {
  group = new Group()
  private cake = extraLayer(true)
  private pancake = extraLayer(false)
  private plate = flyingPlate()
  private vapor = stink()
  private bug = fly()
  private glint = new SpriteMaterial({
    depthWrite: false,
    map: paint(96, 96, c => {
      star(c, 48, 48, 48, '#ffac08')
      star(c, 48, 48, 34, '#fff8c8')
    }),
  })
  private badges = {
    soon: badge('soon'), incoming: badge('incoming'),
    waiting: badge('waiting'), spoiled: badge('spoiled'),
  }
  private reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  private special = special()
  private trays = counters.map(c => {
    const counter = buffet(c)
    this.group.add(counter)
    const gold = this.special.saucer.clone()
    const tag = new Sprite(this.special.tag)
    gold.position.y = plateY
    counter.add(gold, tag)
    const bubble = new Sprite(this.badges.spoiled)
    bubble.visible = false
    counter.add(bubble)
    const food = offsets.map((x, j) => {
      const item = makeDish(c.dish, j !== 0)
      const stale = spoiledDish(c.dish, j !== 0)
      const root = new Group()
      const shade = shadow(1, 0.92, 0.55)
      shade.position.y = 0.002
      const wisp = new Sprite(this.vapor)
      const insect = new Sprite(this.bug)
      const gleam = new Sprite(this.glint)
      const flying = this.plate.clone()
      stale.visible = flying.visible = wisp.visible = insect.visible = gleam.visible = false
      const height = (item.children[0] as Mesh).geometry.boundingBox!.max.y
      item.rotation.y = (j === 1 ? 0.48 : j === 2 ? -0.65 : -0.09) + (c.dish === 'pizza' ? 0.85 : 0)
      stale.rotation.y = item.rotation.y
      root.add(shade, item, stale, flying, wisp, insect, gleam)
      const layers: Mesh[] = []
      if (c.dish === 'pancakes' || c.dish === 'cake') {
        const template = c.dish === 'cake' ? this.cake : this.pancake
        for (let layer = 0; layer < drops; layer++) {
          const piece = template.clone()
          piece.position.y = layer * 0.18
          piece.rotation.y = layer * 0.14
          piece.visible = false
          layers.push(piece)
          root.add(piece)
        }
      }
      root.position.set(x, plateY, 0)
      counter.add(root)
      return { root, x, item, stale, shade, wisp, insect, gleam, flying, layers, height }
    })
    return { counter, bubble, food, gold, tag }
  })
  private refill = counters.map(() => -10)

  restock(index: number, time: number) {
    this.refill[index] = time
  }

  getPosition(index: number, plate: number, destination: Vector3) {
    return this.trays[index]!.food[plate]!.root.getWorldPosition(destination)
  }

  update(game: Round) {
    const { swing, stations, near, time } = game
    this.trays.forEach(({ counter, bubble, food, gold, tag }, i) => {
      const restock = time - this.refill[i]!
      const station = stations[i]!
      const taken = plates - station.left
      const incoming = game.delivery === i
      const serving = incoming && game.chefState === 'serving'
      const progress = serving ? game.serviceProgress : 0
      const clear = 1 - smooth(progress / .26)
      const notice: Notice | null = !station.left ? (incoming ? 'incoming' : 'waiting')
        : station.spoiled ? 'spoiled' : station.freshLeft <= 4 ? 'soon' : null
      const motion = this.reduce ? 0 : time
      const wilt = this.reduce || !station.spoiled ? 0 : Math.sin(Math.PI * clamp((time - station.requested) / .32))
      gold.visible = station.gold && !swingOnPlate(swing, i, 0)
      tag.visible = gold.visible && !notice
      if (tag.visible) {
        const pulse = Math.sin(motion * 4.2 + i)
        tag.position.set(0, plateY + food[0]!.height + .49 + .046 * pulse +
          (i === near && game.stacking ? game.dessert.placed * .18 : 0), 0)
        tag.scale.set(1.32, .79, 1).multiplyScalar(1 + pulse * .025)
      }
      bubble.visible = !!notice && clear > 0
      if (notice && bubble.visible) {
        bubble.material = this.badges[notice]
        const size = notice === 'spoiled' ? .76 : notice === 'waiting' ? .53 : .63
        const pulse = notice === 'soon' && !this.reduce ? .08 * Math.cos(station.freshLeft * 9) : 0
        const bob = this.reduce ? 0 : Math.sin(motion * 3.7 + i) * .047
        const top = station.left ? food[0]!.height * .92 : 0
        const stack = i === near && game.stacking ? game.dessert.placed * .18 : 0
        bubble.position.set(station.left === 1 ? offsets[2]! : 0, plateY + top + stack + .61 + bob, 0)
        bubble.scale.set(1, 1.1, 1).multiplyScalar(size * clear * (1 + pulse + .18 * wilt))
      }
      food.forEach(({ root, x, item, stale, shade, wisp, insect, gleam, flying, layers, height }, j) => {
        const engaged = swingOnPlate(swing, i, j)
        const order = j === 0 ? 2 : j - 1
        const flight = clamp((progress - .3 - order * .13) / .44)
        root.visible = flight > 0 || (clear > 0 && j >= taken && !engaged)
        if (!root.visible) return
        const spoiled = station.spoiled && flight === 0
        const active = i === near && j === taken && !swing && !serving && !spoiled
        const wave = Math.sin(motion * 5.2)
        const stack = active && game.stacking ? game.dessert.placed : 0
        for (let n = 0; n < layers.length; n++) layers[n]!.visible = n < stack
        item.visible = !spoiled
        const offset = stack ? game.dessert.top.x - game.dessert.layers[0]!.x : 0
        item.position.x = offset * .75
        item.scale.x = stack ? game.dessert.top.width : 1
        item.position.y = stack ? stack * .18 : active ? .072 + .045 * wave : 0
        stale.visible = wisp.visible = insect.visible = spoiled
        if (spoiled) {
          const phase = i * 3.4 + j * 2.71
          const drift = motion * 4 + phase
          const buzz = motion * 7 + phase
          stale.scale.y = .91 + .013 * Math.sin(drift) - .17 * wilt
          wisp.position.set(.34 * Math.sign(Math.cos(phase)) + .045 * Math.sin(drift), height * .82 + .25 + .05 * Math.sin(drift), 0)
          wisp.scale.set(.30, .55 + .08 * Math.cos(drift), 1)
          insect.position.set(.46 * Math.cos(buzz), height * .86 + .15 + .12 * Math.sin(buzz * 1.76), .39 * Math.sin(buzz))
          insect.scale.set(.174, .14 + .02 * Math.cos(buzz * 3), 1)
        }
        // Toss from the chef's tray. Stagger the landings and merge the saucer
        // into the static place setting at the bottom of each arc.
        flying.visible = flight > 0 && flight < .995
        shade.visible = !flying.visible
        const bounce = clamp((restock - j * .065) / .38)
        const shining = j === 0 && tag.visible && bounce === 1
        gleam.visible = !this.reduce && ((bounce > 0 && bounce < 1) || shining)
        if (gleam.visible) {
          const phase = shining ? (motion * 1.62) % 1 : bounce
          const left = shining ? Math.sin(motion * Math.PI * 1.62) < 0 : j === 1
          gleam.position.set(left ? -.41 : .41, height + .38 * phase, .18)
          gleam.scale.setScalar(.39 * Math.sin(Math.PI * phase))
        }
        let scale = clear
        if (flight > 0) {
          const t = smooth(flight)
          const arc = 4 * flight * (1 - flight)
          const dx = game.chef.x + Math.sin(game.chef.yaw) * .69 - counter.position.x
          const dz = game.chef.z + Math.cos(game.chef.yaw) * .69 - counter.position.z
          // Fan out the side plates so the chef remains visible behind them.
          const fan = this.reduce ? 0 : x * arc * .34
          const lift = this.reduce ? .14 : x === 0 ? .31 : .82
          root.position.set(dx + (x - dx) * t + fan, 1.05 + (plateY - 1.05) * t + arc * lift, dz * (1 - t))
          root.rotation.z = this.reduce ? 0 : -.18 * (x - dx) * arc
          scale = smooth(flight * (x === 0 ? 1.23 : 2))
          flying.scale.setScalar(1 / sizes[j]!)
        } else {
          root.position.set(x, plateY, 0)
          root.rotation.z = 0
          if (!this.reduce) scale *= 1 + .11 * Math.sin(Math.PI * bounce)
        }
        root.scale.setScalar(sizes[j]! * scale * (active ? 1.055 + wave * .046 : 1))
      })
    })
  }

  reset() {
    this.refill.fill(-10)
  }
}
