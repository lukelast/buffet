import {
  Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, RingGeometry,
  Vector3, type WebGLRenderer,
} from 'three'
import { Cast, Chef } from '../actors'
import { Manager } from '../actors/manager'
import { Customer } from '../actors/customer'
import { Guests } from '../actors/guests'
import { makeDish } from '../food'
import { biteDuration, contact, dashTime, poofAt, popAt, pounceTime, windupTime, type Event, type Round } from '../game/round'
import { clamp, counters, damp, edgeDistance, turn } from '../game/map'
import { Diner } from './diner'
import { Chomp } from './chomp'
import { Effects } from './effects'
import { ServingLine, spoiledDish } from './counters'
import { Washroom } from './washroom'
import { Delivery } from './delivery'
import { shadow } from './kit'
import { Title } from './title'

const earth = new Vector3()
const mouth = new Vector3()
const leap = new Vector3()
const probe = { x: 0, z: 0 }
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))

export class Stage {
  readonly camera = new PerspectiveCamera(54, 1, 0.1, 64)
  readonly diner = new Diner()
  private title = new Title()
  private line = new ServingLine()
  private cast = new Cast()
  private hero = this.cast.get(0)
  private chef = new Chef()
  private manager = new Manager()
  private managerShadow = shadow(1.75, 1.25)
  private shoppers = [0, 1].map(i => {
    const actor = new Customer(i)
    const shade = shadow(1.32, 1.02)
    actor.root.add(shade)
    return actor
  })
  private delivery = new Delivery()
  private bathroom = new Washroom()
  private scrub = 0
  private guests = new Guests()
  private cheer = 0
  private fx = new Effects()
  private chomp = new Chomp()
  private power = 0
  private side = 1
  private closeup = 0
  private heroShadow = shadow(1.65, 1.09)
  private chefShadow = shadow(1.7, 1.16)
  private aim = new Group()
  private flies = counters.map(c => makeDish(c.dish))
  private spoiled = counters.map(c => spoiledDish(c.dish))
  private origin = new Vector3()
  private eyes = new Vector3()
  private heading = Math.PI
  private lookBack = 0
  private size = 0.24
  private shake = 0
  private zoom = 0
  private bounce = 0
  private follow = new Vector3()
  private towards = 0
  private obstacle = 0
  private dustTimer = 0
  private sickTimer = 0
  private glimmer = 0
  private reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  private lastEnding = 0

  constructor(private renderer: WebGLRenderer) {
    const color = new MeshBasicMaterial({ color: 0xf73326, transparent: true, opacity: 0.71, depthWrite: false })
    const warning = new Mesh(new PlaneGeometry(1.26, 3.6), color)
    warning.rotation.x = -Math.PI / 2
    warning.position.z = 1.8
    const ring = new Mesh(new RingGeometry(0.79, 0.9, 44), color)
    ring.rotation.x = -Math.PI / 2
    this.aim.add(warning, ring)
    this.aim.visible = false
    this.chef.root.add(this.delivery.group)
    for (const food of [...this.flies, ...this.spoiled]) food.visible = false
    this.diner.scene.add(this.line.group, this.heroShadow, this.chefShadow, this.hero.root,
      this.manager.root, this.managerShadow, ...this.shoppers.map(s => s.root),
      this.chef.root, this.guests.group, this.fx.group, this.chomp.group, this.aim, this.bathroom.group,
      ...this.flies, ...this.spoiled)
  }

  menu(dt: number) {
    this.title.show(this.renderer, this.diner, dt)
  }

  select(index: number, step = 0) {
    this.diner.scene.remove(this.hero.root)
    this.hero = this.cast.get(index)
    this.diner.scene.add(this.hero.root)
    this.title.select(index, step)
  }

  reset(game: Round) {
    this.follow.set(game.player.x, 0, game.player.z)
    this.lastEnding = this.shake = this.bounce = this.zoom = this.towards = this.obstacle = this.lookBack = 0
    this.heading = game.player.yaw
    this.cheer = 0
    this.scrub = 0
    this.size = game.fullness / 100
    this.hero.root.visible = true
    this.aim.visible = false
    this.fx.clear()
    this.chomp.clear()
    this.power = this.closeup = 0
    this.line.reset()
    this.line.update(game)
    for (const dish of [...this.flies, ...this.spoiled]) dish.visible = false
  }

  event(event: Event, game: Round) {
    const p = game.player
    earth.set(p.x, 0.15, p.z)
    this.hero.mouth.getWorldPosition(mouth)
    switch (event.kind) {
      case 'stack':
        this.line.getPosition(event.index, event.plate, earth)
        this.fx.feast(earth.setY(1.19 + event.layer * 0.18), event.perfect, false)
        this.zoom = 1.2
        break
      case 'swing':
        this.side = game.attempts % 2 ? -1 : 1
        this.power = event.grade === 'perfect' || event.grade === 'bite'
          ? (event.grade === 'perfect' ? 1 : .54) + (game.stations[event.index]!.gold ? .34 : 0) +
            (game.boost ? .12 : 0) + Math.min(.18, game.streak * .03) : 0
        if (event.grade !== 'miss') {
          this.line.getPosition(event.index, event.plate, this.origin)
          if (game.stacking) this.origin.y += game.dessert.placed * 0.18
          const mesh = this.flies[event.index]!.children[0] as Mesh
          this.origin.y += mesh.geometry.boundingBox!.max.y * .5 + .053
          this.lookBack = 1.6
        }
        break
      case 'meal':
        if (event.grade === 'bite' || event.grade === 'perfect') {
          const perfect = event.grade === 'perfect'
          const special = event.cleared || event.fullMenu || event.gold
          if (!this.reduce) {
            this.chomp.hit(p.x, 1.02 + .62 * this.size, p.z, counters[event.index]!.dish, this.power, this.side, event.gold)
            this.fx.crunch(mouth, counters[event.index]!.dish, this.power, special, this.camera.rotation.y)
            if (perfect || special) this.fx.ring(earth, 2.2 + this.power, event.boosted ? 0x54fff2 : 0xffce00)
          }
          this.shake = .054 * this.power
          this.zoom = 3.2 * this.power
          this.bounce = 1
          if (event.cleared || event.fullMenu || (perfect && game.streak >= 3)) this.cheer = 1
        } else {
          this.shake = event.grade === 'miss' ? 0.05 : 0.112
        }
        break
      case 'dash':
        this.fx.ring(earth, 1.75, 0x9bfff4)
        this.zoom = -5
        break
      case 'escape':
        this.cheer = 1
        this.fx.hit(earth.set(game.manager.x, 2, game.manager.z), true)
        this.shake = 0.045
        break
      case 'caught':
        this.fx.hit(earth.setY(1.22))
        this.shake = 0.24
        this.zoom = -5
        break
      case 'scrub':
        this.lookBack = 0
        this.fx.ring(earth, 1.5, 0x42eaff)
        break
      case 'clean':
        this.fx.ring(earth, 2.7, 0x31f9ea)
        this.fx.hit(earth.setY(1.52), true)
        this.zoom = -4
        break
      case 'refill':
        this.line.restock(event.index, game.time)
        break
    }
  }

  private foodFlight(game: Round, yaw: number) {
    this.chomp.stopTrail()
    const swing = game.swing
    for (const dish of this.flies) dish.visible = false
    for (const dish of this.spoiled) dish.visible = false
    if (!swing || swing.grade === 'miss' || game.outcome) return
    const t = clamp(swing.age / contact)
    const item = (swing.spoiled ? this.spoiled : this.flies)[swing.index]!
    item.visible = t < 1
    if (!item.visible) return
    this.hero.mouth.getWorldPosition(mouth)
    const arc = Math.sin(Math.PI * t)
    const dish = counters[swing.index]!.dish
    const mesh = item.children[0] as Mesh
    mesh.position.y = -mesh.geometry.boundingBox!.max.y * .5
    item.position.copy(this.chomp.toss(this.origin, mouth, t, yaw, this.side, this.size, dish, !this.reduce && this.power > 0))
    const size = (.98 + .2 * arc) * (1 - smooth((t - .68) / .32))
    item.scale.set(size, size * (1 + .2 * Math.sin(t * Math.PI * 2)), size)
    item.rotation.set(.25 * arc, yaw + this.side * (t * 3.2 - .6), this.side * arc * .56)
  }

  private runActors(game: Round, dt: number, yaw: number, ending: number) {
    const p = game.player
    const c = game.manager
    const t = game.time + ending
    const won = game.outcome === 'burst'
    const burstAt = won ? popAt : poofAt
    const finalPose = game.outcome ? smooth(ending / 0.6) : 0
    const squash = Math.sin(Math.PI * this.bounce) * this.power
    const swing = game.swing
    const eating = swing && swing.grade !== 'miss'
    const bite = eating ? clamp((swing.age + ending) / biteDuration) : -1
    this.size = damp(this.size, game.fullness / 100, 11, dt)
    this.scrub = damp(this.scrub, game.washing > 0 && !game.outcome ? 1 : 0, 9, dt)
    this.bathroom.update(game)
    this.lookBack = p.speed > 0.3 ? 0 : this.lookBack - dt
    const reacting = eating || game.sick > 0 || game.outcome || this.lookBack > 0
    const poseYaw = reacting ? yaw + this.side * (.19 + .18 * smooth((.53 - bite) / .17)) : p.yaw
    this.heading = turn(this.heading, poseYaw, reacting ? 23 : 11, dt)
    this.hero.root.position.set(p.x, 0, p.z)
    this.hero.root.rotation.y = this.heading
    const hurt = Math.max(0, game.hurt - ending)
    this.hero.root.rotation.z = Math.sin(hurt * 18) * hurt * 0.41
    this.hero.root.position.y = Math.sin(clamp(hurt / 0.74) * Math.PI) * 0.62
    this.hero.root.visible = ending < burstAt
    this.hero.update({
      time: t, dt, fullness: this.size, speed: game.outcome ? 0 : p.speed, dash: game.dashLeft / dashTime,
      bite, oomph: this.reduce ? 0 : this.power, side: this.side, sick: clamp(game.sick * 3), hurt: game.outcome && !won ? finalPose : clamp(game.hurt * 2),
      celebrate: won ? finalPose : 0, title: false, wash: this.scrub,
    })
    const jumpTime = clamp((bite - .54) / .4)
    const jump = this.reduce ? 0 : 4 * jumpTime * (1 - jumpTime) * this.power
    this.hero.root.position.y += jump * .235
    this.hero.root.rotation.z += this.side * (.086 * jump - .046 * squash)
    const inflate = won ? smooth((ending - 0.36) / 0.74) * 0.43 : 0
    const tremble = won && ending > 0.42 ? Math.sin(ending * 48) * 0.032 : 0
    // A third strike bounces the player out, even with a full belly.
    const eject = game.outcome === 'evicted' ? smooth((ending - .4) / .98) : 0
    if (eject && !this.reduce) {
      this.hero.root.rotation.y += eject * Math.PI * 3
      this.hero.root.position.y += Math.sin(eject * Math.PI) * 2.2
    }
    const collapse = !won ? 1 - smooth((ending - 0.52) / 0.91) * 0.95 : 1
    const swell = 1 + inflate + tremble + 0.079 * squash
    this.hero.root.scale.set(swell * collapse, (1 + inflate - tremble - squash * 0.043) * collapse, swell * collapse)
    this.heroShadow.visible = this.hero.root.visible
    this.heroShadow.position.set(p.x, 0.038, p.z)
    this.heroShadow.scale.set(1.14 + this.size * 1.94, 0.83 + this.size * 1.63, 1).multiplyScalar(collapse * swell * (1 - .17 * jump))
    const cook = game.chef
    this.chef.root.position.set(cook.x, 0, cook.z)
    this.chef.root.rotation.y = cook.yaw
    this.chef.update(t, game.outcome ? 0 : cook.speed, 0, 0, 0, 0, this.delivery.update(game))
    this.chefShadow.position.set(cook.x, 0.037, cook.z)
    game.customers.forEach((guest, i) => {
      const actor = this.shoppers[i]!
      actor.root.position.set(guest.position.x, 0, guest.position.z)
      actor.root.rotation.y = guest.yaw
      actor.update(t, game.outcome ? 0 : guest.speed, guest.reach, guest.carrying, guest.plateX, guest.gold)
    })
    const charge = game.managerState === 'windup' ? clamp(1 - game.managerTimer / windupTime) : 0
    this.manager.root.position.set(c.x, 0, c.z)
    this.manager.root.rotation.y = c.yaw
    this.manager.update(t, game.outcome ? 0 : c.speed, game.danger ? 1 : 0,
      game.managerState === 'stunned' ? clamp(game.managerTimer * 2) : 0, charge,
      game.managerState === 'pounce' ? clamp(1 - game.managerTimer / pounceTime) : 0)
    this.managerShadow.position.set(c.x, 0.037, c.z)
    this.aim.position.set(c.x, 0.03, c.z)
    this.aim.rotation.y = c.yaw
    this.aim.visible = charge > 0 && !game.outcome
    this.aim.scale.x = 0.9 + 0.2 * charge
    if (this.lastEnding < burstAt && ending >= burstAt) {
      if (won) {
        this.fx.burst(earth.set(p.x, 1.65, p.z))
        this.shake = 0.39
        this.zoom = -9
      } else this.fx.poof(earth.set(p.x, 0.28, p.z))
    }
    this.lastEnding = ending
    this.cheer = Math.max(0, this.cheer - dt)
    this.guests.update(t, p, won ? finalPose : Math.sin(this.cheer * Math.PI))
    this.dustTimer -= dt
    this.sickTimer -= dt
    this.glimmer -= dt
    if (!game.outcome && game.streak >= 3 && this.glimmer <= 0 && !this.reduce) {
      const phase = t * 13
      this.fx.twinkle(earth.set(p.x + Math.sin(phase) * game.radius, 0.24, p.z + Math.cos(phase) * game.radius))
      this.glimmer = game.streak >= 8 ? 0.073 : 0.14
    }
    if (!game.outcome && game.dashLeft > 0 && this.dustTimer <= 0) {
      this.fx.dust(earth.set(p.x, 0.17, p.z))
      this.dustTimer = 0.022
    }
    if (!game.outcome && game.sick > 0.24 && game.sick < 0.94 && this.sickTimer <= 0) {
      this.hero.mouth.getWorldPosition(mouth)
      this.fx.sick(mouth, leap.set(2.9 * Math.sin(this.heading), 0.95, 2.9 * Math.cos(this.heading)))
      this.sickTimer = 0.031
    }
    this.foodFlight(game, yaw)
    this.chomp.update(dt, yaw)
    this.fx.update(dt, yaw)
  }

  private followCamera(game: Round, dt: number, yaw: number, tilt: number, ending: number) {
    const p = game.player
    // Briefly frame the sink from the side to show the hand action.
    if (this.scrub && !this.reduce) yaw = turn(yaw, 0.69, 3.5, this.scrub)
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const back = Math.max(0, Math.cos(yaw - p.yaw)) * p.speed
    this.towards = damp(this.towards, back, 4, dt)
    this.follow.x = damp(this.follow.x, p.x, 15, dt)
    this.follow.z = damp(this.follow.z, p.z, 15, dt)
    const aspect = innerWidth / innerHeight
    const portrait = clamp((1.18 - aspect) / 0.7)
    const mass = clamp((this.size - 0.25) / 0.75)
    const approach = smooth(ending / 0.85) - smooth((ending - 1.1) / 0.45)
    const { camera, follow } = this
    // Sample the line behind the avatar. Lift the boom if food is in the way,
    // but leave the view alone when looking across a clear aisle.
    let block = 0
    for (const length of [1.1, 2, 2.9]) {
      probe.x = p.x + sin * length
      probe.z = p.z + cos * length
      for (const c of counters) {
        block = Math.max(block, smooth(0.82 - edgeDistance(probe, c)) * Math.min(1, 3.4 - length))
      }
    }
    this.obstacle = damp(this.obstacle, block, block > this.obstacle ? 12 : 5, dt)
    const lift = this.obstacle * Math.max(0, 1.1 - tilt)
    // Keep the counter in view and preserve the player's aim. Only the lens
    // and framing follow the bite, with a lighter push during a chase.
    const age = game.swing ? game.swing.age + ending : 0
    const wanted = smooth(age / .21) * (1 - smooth((age - contact) / .32))
    this.closeup = this.reduce ? 0 : damp(this.closeup, wanted * Math.min(1.14, this.power), 24, dt)
    const close = this.closeup * (game.danger ? .64 : 1) * (1 - .24 * mass)
    const focus = this.reduce ? 0 : this.scrub
    const y = 4.61 + mass * 1.18 + this.towards * 0.82 + tilt + lift - focus * 1.18 - .83 * close
    const reach = 5.06 + mass * 0.9 - this.towards * 0.66 - tilt * 0.42 - 0.57 * lift - 1.74 * focus
    // Shorten the camera arm before it reaches a wall, trading horizontal
    // distance for height so that the player's screen size stays consistent.
    const xLimit = sin > 0 ? 13.81 : follow.z < -9.17 && follow.x > 9.24 ? 9.52 : -13.08
    const zLimit = cos > 0 ? 11.35 : follow.x > 9.6 ? -11.02 : -9.24
    const distance = clamp(Math.min(
      Math.abs(sin) < 0.001 ? reach : (xLimit - follow.x) / sin,
      Math.abs(cos) < 0.001 ? reach : (zLimit - follow.z) / cos,
    ), 0.01, reach)
    const impulse = this.reduce ? 0 : this.shake
    const height = clamp(Math.sqrt(y * y + reach * reach - distance * distance) - approach * 1.78, 2.84, 6.42)
    camera.position.set(
      follow.x + sin * distance + Math.sin(game.time * 155 + ending * 47) * impulse,
      height + Math.cos(game.time * 110 + ending * 95) * impulse,
      follow.z + cos * distance,
    )
    const center = 1 + 0.28 * mass + 0.32 * approach
    const pitch = Math.atan2(height - center, distance) - 0.14 + 0.14 * this.towards + 0.07 * approach + 0.057 * portrait + close * (.119 - .037 * portrait)
    camera.rotation.set(-pitch, yaw, this.side * close * .038, 'YXZ')
    camera.aspect = aspect
    camera.fov = 56 + portrait * 10 - (this.reduce ? 0 : this.zoom + 4 * approach + 10.5 * close)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.diner.update(camera)
    this.shake = damp(this.shake, 0, 12, dt)
    this.zoom = damp(this.zoom, 0, 8.6, dt)
    this.bounce = Math.max(0, this.bounce - dt * 2.9)
  }

  projectManager(game: Round) {
    const p = this.eyes.set(game.manager.x, 2.75, game.manager.z).applyMatrix4(this.camera.matrixWorldInverse)
    if (p.z >= -0.1) return { x: Math.sign(p.x), y: 1.5 }
    p.applyMatrix4(this.camera.projectionMatrix)
    return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 }
  }

  play(game: Round, dt: number, yaw: number, tilt: number, ending: number) {
    this.line.update(game)
    this.runActors(game, dt, yaw, ending)
    this.followCamera(game, dt, yaw, tilt, ending)
    this.renderer.render(this.diner.scene, this.camera)
  }
}
