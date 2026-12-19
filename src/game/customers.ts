import { clamp, constrain, counters, direction, distance, turn, Walker, type Point } from './map'
import type { Round } from './round'

const pickupTime = 1.05

/** A regular goes for a single plate, carries it home, then queues again.
 * Customers yield the last plate of each dish and sit out shortages. */
export class Regular extends Walker {
  private home
  private wait: number
  private visits = 0
  readonly position = { x: 0, z: 0 }
  targetIndex = -1
  carrying = -1
  gold = false
  plateX = 0
  reach = 0

  constructor(private side: -1 | 1) {
    super(side * 11.14, 0, -side * Math.PI / 2)
    this.home = { x: this.x, z: this.z }
    this.wait = 0.75
    Object.assign(this.position, this.home)
  }

  private choose(game: Round) {
    let best = -Infinity
    if (game.freshPlates <= 5) return
    for (const [i, tray] of game.stations.entries()) {
      if (tray.left < 2 || tray.spoiled || tray.freshLeft < 4) continue
      if (game.customers.some(other => other.targetIndex === i)) continue
      // The regular nearest a fresh special usually gets there first.
      const d = distance(this, counters[i]!)
      if (d > 15) continue
      const preferred = this.visits % 2 ? 1 : -1
      const cross = !this.visits && counters[i]!.dish === 'sushi' ? 6 : 0
      const score = (tray.gold ? 30 : 0) + cross + preferred * Math.sign(counters[i]!.z) * 3 + tray.left - d * 0.38
      if (score > best) {
        best = score
        this.targetIndex = i
      }
    }
    this.reroute()
  }

  update(game: Round, dt: number) {
    const { x, z } = this
    if (this.targetIndex < 0) {
      if (distance(this, this.home) > 0.19) this.walk(this.home, 2.55, dt)
      else if (this.carrying >= 0) {
        this.yaw = turn(this.yaw, this.side * Math.PI / 2, 9, dt)
        this.wait -= dt
        if (this.wait <= 0) {
          this.carrying = -1
          this.gold = false
          this.wait = 3.5
        }
      } else {
        this.wait -= dt
        if (this.wait <= 0) {
          this.choose(game)
          this.wait = 0.7
        }
      }
    } else this.collect(game, dt)
    this.stride(x, z, dt, 3)

    // Follow the path with a little freedom to yield in the aisle. Only
    // the regular steps aside, so crowds can't block a dash or a delivery.
    const p = this.position
    // Limit how far an avatar rushing past can push a customer along the aisle.
    const follow = Math.min(1 - dt * 7, 1.05 / Math.max(.01, Math.hypot(p.x - x, p.z - z)))
    p.x = this.x + (p.x - x) * follow
    p.z = this.z + (p.z - z) * follow
    this.giveWay(game.manager, .83)
    this.giveWay(game.chef, .85)
    if (this.side > 0) this.giveWay(game.customers[0]!.position, .73)
    this.giveWay(game.player, game.radius + .44)
    constrain(p, .38)
  }

  private giveWay(other: Point, space: number) {
    const p = this.position
    const d = distance(p, other)
    if (d >= space) return
    // Sidestep along the counter if the player is reaching for the same meal.
    if (this.targetIndex >= 0 && Math.abs(p.z - counters[this.targetIndex]!.z) < 1.78) {
      const width = Math.sqrt(Math.max(0, space ** 2 - (p.z - other.z) ** 2))
      p.x = other.x + (p.x > other.x ? width : -width)
    } else {
      const angle = direction(other, p)
      p.x = other.x + Math.sin(angle) * space
      p.z = other.z + Math.cos(angle) * space
    }
  }

  private collect(game: Round, dt: number) {
    const index = this.targetIndex
    const tray = game.stations[index]!
    const counter = counters[index]!
    const spot = { x: counter.x + (tray.left === 2 ? -1.16 : 0), z: counter.z - Math.sign(counter.z) * 1.58 }
    if (tray.left > 1 && !tray.spoiled && game.freshPlates > 5) {
      if (distance(this, spot) > 0.19) {
        this.reach = 0
        this.walk(spot, this.visits ? 2.33 : 1.85, dt)
        return
      }
      this.yaw = turn(this.yaw, direction(this.position, { x: spot.x, z: counter.z }), 12, dt)
      this.reach = clamp(this.reach + dt / pickupTime)
      if (this.reach < 1) return
      // A bite in flight and a partially built dessert own their plate.
      if (game.swing?.index === index || (game.near === index && game.dessert.reserved)) return
      this.carrying = index
      this.gold = tray.gold
      this.plateX = spot.x
      tray.left--
      game.events.push({ kind: 'pickup', index, gold: tray.gold })
      tray.gold = false
    }
    this.targetIndex = -1
    this.visits++
    this.reach = 0
    this.wait = 0.7
    this.reroute()
  }
}
