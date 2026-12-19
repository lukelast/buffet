import type { Dish } from '../food'

export type Point = { x: number; z: number }
export type Counter = Point & { dish: Dish; name: string; color: number }

export const hall = { x: 11.8, z: 9.6 }
// The tiled corner opens directly onto the east aisle, beyond the kitchen pass.
export const bathroom = { left: 9.24, right: 14.07, front: -7.22, back: -11.78 }
export const sink = { x: 10.89, z: bathroom.back }
export const counterSize = { x: 1.95, z: 0.91, corner: 0.49, top: 1.07 }
export const counters: Counter[] = [
  { x: 0, z: 3.7, dish: 'burger', name: 'Burgers', color: 0xe93436 },
  { x: -7.25, z: 3.7, dish: 'pizza', name: 'Pizza', color: 0xf36822 },
  { x: 7.25, z: 3.7, dish: 'cake', name: 'Cake', color: 0xf65082 },
  { x: -7.25, z: -3.7, dish: 'chicken', name: 'Chicken', color: 0xe44826 },
  { x: 0, z: -3.7, dish: 'sushi', name: 'Sushi', color: 0x00a69b },
  { x: 7.25, z: -3.7, dish: 'pancakes', name: 'Pancakes', color: 0xf78a10 },
]

export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const direction = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export const damp = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt))
export function turn(yaw: number, target: number, speed: number, dt: number) {
  const difference = target - yaw
  const delta = Math.atan2(Math.sin(difference), Math.cos(difference))
  return yaw + damp(0, delta, speed, dt)
}

const innerX = counterSize.x - counterSize.corner
const innerZ = counterSize.z - counterSize.corner

// Circle versus rounded rectangle. Movement, reach and pathfinding all use the same profile.
export function edgeDistance(point: Point, counter: Counter) {
  const x = Math.max(0, Math.abs(point.x - counter.x) - innerX)
  const z = Math.max(0, Math.abs(point.z - counter.z) - innerZ)
  return Math.hypot(x, z) - counterSize.corner
}

export function constrain(p: Point, radius: number, enterBathroom = false) {
  const west = bathroom.left - p.x
  const north = -hall.z - p.z
  const east = p.x - hall.x
  const south = p.z - bathroom.front
  // Slide around the two corners at the kitchen and the last diner booth.
  if (enterBathroom && west < 0 && north < 0 && Math.hypot(west, north) < radius) {
    const scale = radius / Math.hypot(west, north)
    p.x = bathroom.left - west * scale
    p.z = -hall.z - north * scale
  }
  if (enterBathroom && east < 0 && south < 0 && Math.hypot(east, south) < radius) {
    const scale = radius / Math.hypot(east, south)
    p.x = hall.x + east * scale
    p.z = bathroom.front + south * scale
  }
  if (enterBathroom && p.z < -hall.z && p.x > bathroom.left) p.x = Math.max(p.x, bathroom.left + radius)
  if (enterBathroom && p.x > hall.x && p.z < bathroom.front) p.z = Math.min(p.z, bathroom.front - radius)
  const right = enterBathroom && p.z < bathroom.front ? bathroom.right : hall.x
  const back = enterBathroom && p.x > bathroom.left ? bathroom.back : -hall.z
  p.x = clamp(p.x, -hall.x + radius, right - radius)
  p.z = clamp(p.z, back + radius, hall.z - radius)
  for (const c of counters) {
    const x = p.x - c.x
    const z = p.z - c.z
    const dx = x - clamp(x, -innerX, innerX)
    const dz = z - clamp(z, -innerZ, innerZ)
    const d = Math.hypot(dx, dz)
    const limit = radius + counterSize.corner
    if (d >= limit) continue
    if (d < 1e-6) {
      p.z = c.z + (z >= 0 ? 1 : -1) * (counterSize.z + radius)
    } else {
      p.x += dx * (limit / d - 1)
      p.z += dz * (limit / d - 1)
    }
  }
}

// The dining room never changes, so we can reuse the shortest paths between
// aisle corners. Only the links from moving characters are dynamic.
export const npcRadius = 0.47
const nodes: Point[] = counters.flatMap(c => [-1, 1].flatMap(x => [-1, 1].map(z => ({
  x: c.x + x * (counterSize.x + npcRadius + 0.09),
  z: c.z + z * (counterSize.z + npcRadius + 0.09),
}))))

export function clearPath(a: Point, b: Point) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const count = Math.ceil(Math.hypot(dx, dz) / 0.32)
  for (let i = 1; i < count; i++) {
    const x = a.x + dx * i / count
    const z = a.z + dz * i / count
    for (const c of counters) {
      if (Math.abs(x - c.x) > counterSize.x + npcRadius || Math.abs(z - c.z) > counterSize.z + npcRadius) continue
      if (edgeDistance({ x, z }, c) < npcRadius - 0.01) return false
    }
  }
  return true
}
const costs = nodes.map(a => nodes.map(b => clearPath(a, b) ? distance(a, b) : Infinity))
for (const [k, row] of costs.entries()) {
  for (const from of costs) {
    const via = from[k]!
    for (let j = 0; j < nodes.length; j++) from[j] = Math.min(from[j]!, via + row[j]!)
  }
}

export function waypoint(from: Point, to: Point) {
  if (clearPath(from, to)) return to
  let best = Infinity
  let chosen = to
  const endCosts = nodes.map(n => clearPath(n, to) ? distance(n, to) : Infinity)
  nodes.forEach((n, i) => {
    const first = distance(from, n)
    if (first < 0.1 || !clearPath(from, n)) return
    const row = costs[i]!
    for (let j = 0; j < nodes.length; j++) {
      const total = first + row[j]! + endCosts[j]!
      if (total < best) {
        chosen = n
        best = total
      }
    }
  })
  return chosen
}

// Each character keeps its own route. Recheck moving targets a few times
// per second instead of solving the visibility graph on every physics step.
export class Walker {
  speed = 0
  private target?: Point
  private pathTimer = 0

  constructor(public x: number, public z: number, public yaw = 0) {}

  reroute() {
    this.pathTimer = 0
  }

  walk(to: Point, speed: number, dt: number) {
    this.pathTimer -= dt
    if (this.pathTimer <= 0 || !this.target || distance(this, this.target) < 0.14) {
      this.target = waypoint(this, to)
      this.pathTimer = 0.14
    }
    if (distance(this, this.target) < 0.1) return
    const angle = direction(this, this.target)
    this.yaw = turn(this.yaw, angle, 13, dt)
    this.x += Math.sin(angle) * speed * dt
    this.z += Math.cos(angle) * speed * dt
  }

  stride(x: number, z: number, dt: number, runSpeed = 4) {
    constrain(this, npcRadius)
    this.speed = damp(this.speed, clamp(Math.hypot(this.x - x, this.z - z) / dt / runSpeed), 14, dt)
  }
}
