import {
  type Point, clamp, distance, direction, damp, turn, hall, counters,
  edgeDistance, constrain, Walker, clearPath, sink,
} from './map'
import { Dessert, drops } from './dessert'
import { Regular } from './customers'

export const step = 1 / 120
export const plates = 3
export const biteDuration = 0.6
export const dashCooldown = 2.1
export const serviceTime = 1.15
export const washTime = 1.2
export const boostTime = 12
export const washCooldown = 36
// Stagger the opening trays, then let the chef bring larger batches in rotation.
const firstBatch = [21, 32, 44, 14, 26, 37]
export const freshness = 38
export const streakTime = 6
export const warningTime = 2.3
export const digestion = 0.85
export const spoiledLoss = 8
export const managerLoss = 12
export const catchLimit = 3
export const goldBonus = 6
export const dessertBonus = 2
export const startFullness = 24
export const openingGrace = 5
export const popAt = 1.13
export const poofAt = 1.4
export const windupTime = 0.64
export const pounceTime = 0.34
export const dashTime = 0.24
export const contact = biteDuration * 0.46
export type Grade = 'perfect' | 'bite' | 'miss' | 'stale'
export type Outcome = 'burst' | 'starved' | 'evicted'
export type Event =
  | { kind: 'swing'; grade: Grade; index: number; plate: number }
  | { kind: 'stack'; layer: number; perfect: boolean; index: number; plate: number }
  | { kind: 'pickup'; index: number; gold: boolean }
  | { kind: 'caught'; catches: number }
  | { kind: 'meal'; index: number; grade: Grade; gold: boolean; amount: number; cleared: boolean; fullMenu: boolean; boosted: boolean }
  | { kind: 'refill' | 'spoils' | 'serve'; index: number }
  | { kind: 'scrub' | 'clean' }
  | { kind: 'ready' | 'alert' | 'dash' | 'evicted' | 'escape' | 'low' | 'burst' | 'starved' | 'far' }

export type ManagerState = 'patrol' | 'alert' | 'chase' | 'windup' | 'pounce' | 'stunned'
export type ChefState = 'ready' | 'fetching' | 'delivering' | 'serving'
export type Gauge = {
  cursor: number
  center: number
  good: number
  gold: number
  stale: number
  staleLeft: boolean
}

export function rate(g: Gauge): Grade {
  const diff = Math.abs(g.cursor - g.center)
  if (diff <= g.gold) return 'perfect'
  if (diff <= g.good) return 'bite'
  if ((g.staleLeft ? g.cursor : 1 - g.cursor) < g.stale) return 'stale'
  return 'miss'
}

type Runner = Point & { yaw: number; speed: number }

export class Round {
  events: Event[] = []
  time = 0
  outcome: Outcome | null = null
  loss: 'caught' | 'evicted' | 'hungry' | 'spoiled' = 'hungry'
  fullness = startFullness
  player: Runner = { x: 0, z: 6.14, yaw: Math.PI, speed: 0 }
  chef = new Walker(-5, -8.3, Math.PI / 2)
  chefState: ChefState = 'ready'
  chefTimer = 0
  delivery = -1
  customers = [new Regular(-1), new Regular(1)]
  manager = new Walker(-2.25, -6.48, Math.PI / 2)
  managerState: ManagerState = 'patrol'
  managerTimer = 16
  chases = 0
  private patrolSide = 1
  private velocity = { x: 0, z: 0 }
  private dashVector = { x: 0, z: 0 }
  private push = { x: 0, z: 0 }
  dashLeft = 0
  cooldown = 0
  hurt = 0
  sick = 0
  streak = 0
  bestStreak = 0
  streakLeft = 0
  eaten = 0
  perfects = 0
  cleared = 0
  catches = 0
  spoiled = 0
  escapes = 0
  attempts = 0
  private low = false
  private failedReach = 0
  stations = counters.map((_, i) => ({
    left: plates, gold: false, freshLeft: firstBatch[i]!, spoiled: false, requested: Infinity, cycle: 0, tasted: false,
  }))
  washing = 0
  boost = 0
  washWait = 0
  near = -1
  swing: { age: number; grade: Grade; index: number; plate: number; boosted: boolean; spoiled: boolean } | null = null
  gauge: Gauge = { cursor: 0.06, center: 0.5, good: 0.22, gold: 0.066, stale: 0, staleLeft: false }
  private phase = 0.06
  private tempo = 0.7
  dessert = new Dessert()

  get stacking() {
    if (this.stations[this.near]?.spoiled) return false
    const dish = counters[this.near]?.dish
    return dish === 'cake' || dish === 'pancakes'
  }

  constructor(special: 'chicken' | 'pancakes' = 'chicken') {
    const index = counters.findIndex(c => c.dish === special)
    this.stations[index]!.gold = true
    this.selectStation()
    this.events.length = 0
  }

  get radius() {
    return 0.31 + this.fullness * 0.0079
  }

  get canEat() {
    return !this.washing && !this.swing && !this.dessert.falling && this.sick <= 0 && this.hurt <= 0 && this.dashLeft <= 0 && !this.outcome
  }

  get danger() {
    return this.managerState === 'alert' || this.managerState === 'chase' ||
      this.managerState === 'windup' || this.managerState === 'pounce'
  }

  get atSink() {
    return distance(this.player, sink) < this.radius + 1.68
  }

  get serviceProgress() {
    return this.chefState === 'serving' ? clamp(1 - this.chefTimer / serviceTime) : 0
  }

  get freshPlates() {
    return this.stations.reduce((total, s) => total + (s.spoiled ? 0 : s.left), 0)
  }

  get stars() {
    const won = this.outcome === 'burst'
    return [won, won && this.catches === 0, won && this.stations.every(s => s.tasted)]
  }

  private selectStation() {
    let best = this.radius + 1.35
    let choice = -1
    counters.forEach((c, i) => {
      if (!this.stations[i]!.left || (this.chefState === 'serving' && this.delivery === i)) return
      const d = edgeDistance(this.player, c)
      if (d < best) {
        choice = i
        best = d
      }
    })
    if (this.near !== choice) {
      this.near = choice
      if (choice >= 0) {
        this.resetGauge()
        this.events.push({ kind: 'ready' })
      } else this.dessert.reset(0)
    }
  }

  private resetGauge() {
    const station = this.stations[this.near]!
    this.dessert.reset(this.near * 3 + station.cycle + this.attempts)
    if (this.stacking) return
    const seed = this.near * 3 + (plates - station.left) * 7 + station.cycle + this.attempts * 2
    const warmup = this.eaten < 2
    this.gauge.center = warmup ? 0.5 : [0.42, 0.6, 0.48, 0.68, 0.33][seed % 5]!
    this.gauge.good = warmup ? 0.265 : 0.209 - Math.min(this.fullness / 3300, 0.03)
    this.gauge.gold = warmup ? 0.09 : 0.068
    this.gauge.staleLeft = this.gauge.center > 0.5
    this.gauge.stale = warmup ? 0 : 0.16
    this.phase = this.gauge.staleLeft ? 1.04 : 0.04
    this.tempo = warmup ? 0.68 : 0.74 + (seed % 4) * 0.068
    this.gauge.cursor = 1 - Math.abs(this.phase - 1)
  }

  eat() {
    if (!this.canEat) return
    if (this.atSink) {
      if (this.washWait <= 0) {
        this.washing = washTime
        this.events.push({ kind: 'scrub' })
      }
      return
    }
    if (this.near < 0) {
      if (this.failedReach <= 0) {
        this.events.push({ kind: 'far' })
        this.failedReach = 1
      }
      return
    }
    if (this.stations[this.near]!.spoiled) {
      this.swingAt('stale')
      return
    }
    if (this.stacking) this.dessert.drop()
    else this.swingAt(rate(this.gauge))
  }

  private stackLayer() {
    const grade = this.dessert.tick(step)
    if (!grade) return
    if (grade === 'miss') {
      this.swingAt('miss')
      return
    }
    const layer = this.dessert.placed
    const plate = plates - this.stations[this.near]!.left
    this.events.push({ kind: 'stack', layer, perfect: grade === 'perfect', index: this.near, plate })
    if (layer === drops) this.swingAt(this.dessert.top.width === 1 ? 'perfect' : 'bite')
  }

  private swingAt(grade: Grade) {
    const index = this.near
    const station = this.stations[index]!
    const plate = plates - station.left
    this.attempts++
    this.swing = { age: 0, grade, index, plate, boosted: this.boost > 0, spoiled: station.spoiled }
    this.events.push({ kind: 'swing', grade, index, plate })
  }

  private swallow() {
    const { grade, index, boosted } = this.swing!
    let gold = false
    let amount = 0
    let cleared = false
    let fullMenu = false
    if (grade !== 'miss') {
      const station = this.stations[index]!
      gold = station.gold && grade !== 'stale'
      station.gold = false
      station.left--
      if (station.left === 0 && !station.spoiled) station.requested = this.time
      if (grade === 'stale') {
        this.spoiled++
        amount = -spoiledLoss
        this.sick = 1.12
      } else {
        if (!station.tasted) {
          station.tasted = true
          fullMenu = this.stations.every(s => s.tasted)
        }
        this.eaten++
        this.streak++
        this.bestStreak = Math.max(this.streak, this.bestStreak)
        this.streakLeft = streakTime
        if (grade === 'perfect') this.perfects++
        cleared = station.left === 0
        if (cleared) this.cleared++
        const bonus = Number(this.streak >= 3) + Number(this.streak >= 8)
        amount = (grade === 'perfect' ? 6 : 4) + bonus + (cleared ? 2 : 0)
        if (this.stacking) amount += dessertBonus
        if (gold) amount += goldBonus
        if (boosted) amount *= 2
      }
    }
    if (grade === 'miss' || grade === 'stale') this.breakStreak()
    this.fullness = clamp(this.fullness + amount, 0, 100)
    this.events.push({ kind: 'meal', index, grade, gold, amount, cleared, fullMenu, boosted })
    if (this.fullness === 100) this.finish('burst')
    else if (this.fullness === 0) {
      this.loss = 'spoiled'
      this.finish('starved')
    }
  }

  private finish(kind: Outcome) {
    this.outcome = kind
    this.events.push({ kind })
  }

  private breakStreak() {
    this.streakLeft = 0
    this.streak = 0
  }

  dash(input: Point) {
    if (this.outcome || this.cooldown > 0 || this.hurt > 0 || this.sick > 0 || this.washing) return
    const counterDash = this.managerState === 'windup' || this.managerState === 'pounce'
    const angle = input.x || input.z ? Math.atan2(input.x, input.z)
      : counterDash ? direction(this.player, this.manager) : this.player.yaw
    this.dashVector.x = Math.sin(angle)
    this.dashVector.z = Math.cos(angle)
    this.dashLeft = dashTime
    this.cooldown = dashCooldown
    this.events.push({ kind: 'dash' })
  }

  private move(dt: number, input: Point) {
    const p = this.player
    const jogging = Math.hypot(input.x, input.z)
    const weight = clamp((this.fullness - 20) / 80)
    const speed = (5.95 - 3.06 * weight ** 1.32) / Math.max(1, jogging)
    const slow = this.hurt > 0 ? 0.05 : this.sick > 0 ? 0.28 : this.swing ? 0.45 : 1
    const rate = jogging > 0 ? 19 : 26
    this.velocity.x = damp(this.velocity.x, input.x * speed * slow, rate, dt)
    this.velocity.z = damp(this.velocity.z, input.z * speed * slow, rate, dt)
    const dashSpeed = this.dashLeft > 0 ? 10 + this.dashLeft * 40 : 0
    const vx = dashSpeed ? this.dashVector.x * dashSpeed : this.velocity.x + this.push.x
    const vz = dashSpeed ? this.dashVector.z * dashSpeed : this.velocity.z + this.push.z
    this.push.x *= Math.exp(-6 * dt)
    this.push.z *= Math.exp(-6 * dt)
    const x = p.x
    const z = p.z
    p.x += vx * dt
    p.z += vz * dt
    constrain(p, this.radius, true)
    p.speed = damp(p.speed, clamp(Math.hypot(p.x - x, p.z - z) / dt / 5.5), 15, dt)
    if (jogging || dashSpeed) p.yaw = turn(p.yaw, Math.atan2(vx, vz), 20, dt)
    else if (this.near >= 0) p.yaw = turn(p.yaw, direction(p, counters[this.near]!), 8, dt)
  }

  private setManager(state: ManagerState, time: number) {
    this.managerState = state
    this.managerTimer = time
    this.manager.reroute()
  }

  private requestDelivery() {
    // FIFO includes empty and expired trays. Never swap food mid-bite.
    let oldest = Infinity
    for (const [i, tray] of this.stations.entries()) {
      if (tray.requested < oldest) {
        oldest = tray.requested
        this.delivery = i
      }
    }
    if (this.delivery >= 0) {
      this.chefState = 'fetching'
      this.chef.reroute()
    }
  }

  private supply(dt: number) {
    const { x, z } = this.chef
    this.chefTimer -= dt
    if (this.chefState === 'ready') this.requestDelivery()
    if (this.delivery < 0) {
      const pass = { x: -3.7, z: -8.3 }
      if (distance(pass, this.chef) > 0.22) this.chef.walk(pass, 2.2, dt)
      else this.chef.yaw = turn(this.chef.yaw, 0, 6, dt)
    } else this.deliver(dt)
    this.chef.stride(x, z, dt)
    for (const guest of this.customers) guest.update(this, dt)
  }

  private deliver(dt: number) {
    const index = this.delivery
    const target = counters[index]!
    const c = this.chef
    const rush = this.freshPlates <= 3 ? 1.6 : 1
    if (this.chefState === 'fetching') {
      const pass = { x: clamp(target.x, -6.3, 6.3), z: -8.62 }
      if (distance(c, pass) > 0.27) c.walk(pass, 4.68 * rush, dt)
      else {
        c.yaw = Math.PI
        this.chefState = 'delivering'
        this.chefTimer = 0.39
        c.reroute()
      }
    } else if (this.chefState === 'delivering') {
      if (this.chefTimer > 0) return
      const approach = { x: target.x, z: target.z - 1.6 }
      if (distance(c, approach) > 0.15) c.walk(approach, 4.15 * rush, dt)
      else if (this.swing?.index !== index) {
        this.chefState = 'serving'
        this.chefTimer = serviceTime
        this.events.push({ kind: 'serve', index })
      }
    } else {
      c.yaw = turn(c.yaw, direction(c, target), 20, dt)
      if (this.chefTimer > 0) return
      const tray = this.stations[index]!
      tray.left = plates
      tray.spoiled = false
      tray.gold = true
      tray.freshLeft = freshness
      tray.requested = Infinity
      tray.cycle++
      this.delivery = -1
      this.events.push({ kind: 'refill', index })
      this.chefState = 'ready'
      c.reroute()
    }
  }

  private pursue(dt: number) {
    const c = this.manager
    const p = this.player
    const x = c.x
    const z = c.z
    const dist = distance(c, p)
    this.managerTimer -= dt
    switch (this.managerState) {
      case 'patrol': {
        if (this.managerTimer <= 0 || (this.chases === 0 && this.eaten >= 3)) {
          this.chases++
          this.setManager('alert', this.chases === 1 ? warningTime : 1.35)
          this.events.push({ kind: 'alert' })
          break
        }
        const goal = { x: this.patrolSide * (hall.x - 2), z: -6.48 }
        if (distance(c, goal) < 0.4) this.patrolSide *= -1
        c.walk(goal, 1.62, dt)
        break
      }
      case 'alert':
        c.yaw = turn(c.yaw, direction(c, p), 10, dt)
        if (this.managerTimer <= 0) {
          this.setManager('chase', 10)
        }
        break
      case 'chase':
        if (this.managerTimer <= 0) {
          this.events.push({ kind: 'escape' })
          this.setManager('patrol', 7)
        } else if (dist < 2.05 + this.radius && clearPath(c, p)) {
          this.setManager('windup', windupTime)
          c.yaw = direction(c, p)
        } else {
          c.walk(p, 3.15 + this.fullness * 0.016, dt)
        }
        break
      case 'windup':
        if (this.managerTimer > 0.4) c.yaw = turn(c.yaw, direction(c, p), 14, dt)
        if (this.managerTimer <= 0) this.setManager('pounce', pounceTime)
        break
      case 'pounce':
        c.x += Math.sin(c.yaw) * 10.6 * dt
        c.z += Math.cos(c.yaw) * 10.6 * dt
        if (this.managerTimer <= 0) {
          this.escapes++
          this.events.push({ kind: 'escape' })
          this.setManager('stunned', 1.6)
        }
        break
      case 'stunned':
        if (this.managerTimer <= 0) this.setManager('patrol', 3.4)
        break
    }
    c.stride(x, z, dt)
    if (!this.danger || distance(c, p) > this.radius + 0.59) return
    if (this.dashLeft > 0) {
      this.escapes++
      this.setManager('stunned', 3.4)
      this.events.push({ kind: 'escape' })
    } else if (this.managerState === 'pounce') {
      this.catches++
      this.washing = 0
      this.hurt = 0.74
      const away = direction(c, p)
      this.push.x = Math.sin(away) * 21
      this.push.z = Math.cos(away) * 21
      this.fullness = Math.max(0, this.fullness - managerLoss)
      this.dessert.reset(0)
      this.breakStreak()
      this.setManager('patrol', 7)
      this.events.push({ kind: 'caught', catches: this.catches })
      if (this.catches >= catchLimit) {
        this.loss = 'evicted'
        this.finish('evicted')
      } else if (this.fullness === 0) {
        this.loss = 'caught'
        this.finish('starved')
      }
    }
  }

  tick(input: Point) {
    if (this.outcome) return
    this.time += step
    this.cooldown = Math.max(0, this.cooldown - step)
    this.dashLeft = Math.max(0, this.dashLeft - step)
    this.sick = Math.max(0, this.sick - step)
    this.hurt = Math.max(0, this.hurt - step)
    this.failedReach -= step
    if (this.streakLeft > 0 && (this.streakLeft -= step) <= 0) this.breakStreak()
    this.boost = Math.max(0, this.boost - step)
    this.washWait = Math.max(0, this.washWait - step)
    this.stations.forEach((s, index) => {
      if (!s.left || s.spoiled || (this.swing?.index === index && !this.swing.spoiled)) return
      s.freshLeft = Math.max(0, s.freshLeft - step)
      if (s.freshLeft > 0) return
      s.spoiled = true
      s.gold = false
      s.requested = this.time
      if (this.near === index) this.dessert.reset(0)
      this.events.push({ kind: 'spoils', index })
    })
    if (this.swing) {
      const was = this.swing.age
      this.swing.age += step
      if (was < contact && this.swing.age >= contact) this.swallow()
      if (this.outcome) return
      if (this.swing.age >= biteDuration) {
        this.swing = null
        if (this.near >= 0 && this.stations[this.near]!.left) this.resetGauge()
      }
    }
    if (this.time > openingGrace || this.eaten > 0) this.fullness = Math.max(0, this.fullness - digestion * step)
    if (this.fullness === 0) {
      this.finish('starved')
      return
    }
    if (this.fullness <= 12 && !this.low) {
      this.low = true
      this.events.push({ kind: 'low' })
    } else if (this.fullness > 20) this.low = false
    if (this.washing > 0) {
      const p = this.player
      this.velocity.x = this.velocity.z = p.speed = 0
      p.x = damp(p.x, sink.x, 12, step)
      p.z = damp(p.z, sink.z + this.radius + 0.24, 12, step)
      p.yaw = turn(p.yaw, Math.PI, 15, step)
      this.washing = Math.max(0, this.washing - step)
      if (this.washing === 0) {
        this.boost = boostTime
        this.washWait = washCooldown
        this.events.push({ kind: 'clean' })
      }
    } else this.move(step, input)
    if (!this.swing) this.selectStation()
    if (this.stacking && !this.swing) {
      this.stackLayer()
    } else if (this.near >= 0 && this.canEat && !this.stations[this.near]!.spoiled) {
      this.phase = (this.phase + step * this.tempo) % 2
      this.gauge.cursor = 1 - Math.abs(this.phase - 1)
    }
    this.supply(step)
    this.pursue(step)
  }
}
