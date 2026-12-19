import { expect, test } from '@playwright/test'
import { constrain, counters, distance, edgeDistance, hall, sink, type Point } from '../src/game/map'
import {
  biteDuration, catchLimit, goldBonus, managerLoss, dashCooldown, digestion, plates, rate, serviceTime,
  Round, spoiledLoss, dessertBonus, startFullness, step, boostTime, washTime, washCooldown,
} from '../src/game/round'

const still = { x: 0, z: 0 }
function advance(round: Round, seconds: number, input = still) {
  for (let i = 0; i < Math.round(seconds / step); i++) round.tick(input)
}
function until(round: Round, condition: () => boolean, timeout = 5) {
  for (let i = 0; i < timeout / step; i++) {
    if (condition()) return
    round.tick(still)
  }
  throw Error('Condition never satisfied after ' + round.time.toFixed(2) + 's')
}
function perfect(round: Round) {
  until(round, () => round.canEat && rate(round.gauge) === 'perfect')
  round.eat()
  advance(round, biteDuration + 0.01)
}
function visit(r: Round, x: number, z: number) {
  const p = { x, z }
  for (let i = 0; i < 4 / step && distance(r.player, p) > 0.17 && !r.outcome; i++) {
    const dx = x - r.player.x
    const dz = z - r.player.z
    const d = Math.hypot(dx, dz)
    r.tick({ x: dx / d, z: dz / d })
  }
  if (!r.outcome) expect(distance(r.player, p)).toBeLessThan(0.2)
}
function dropLayer(r: Round, offset = 0) {
  until(r, () => r.canEat && r.stacking && Math.abs(r.dessert.x - r.dessert.top.x - offset) < 0.025)
  r.eat()
  until(r, () => !r.dessert.falling)
}
function bites(r: Round, count = plates) {
  for (let i = 0; i < count && !r.outcome; i++) {
    if (r.stacking) {
      dropLayer(r)
      dropLayer(r)
      until(r, () => r.canEat || !!r.outcome)
    } else perfect(r)
  }
}

test('time the bite, get feedback on contact and consume only one plate', () => {
  const r = new Round()
  expect(r.near).toBe(0)
  r.eat()
  expect(r.swing?.grade).toBe('miss')
  advance(r, 0.8)
  expect(r.eaten).toBe(0)
  expect(r.stations[0]!.left).toBe(plates)
  until(r, () => rate(r.gauge) === 'bite')
  r.eat()
  r.eat()
  advance(r, 0.19)
  expect(r.fullness).toBe(startFullness)
  advance(r, 0.17)
  expect(r.fullness).toBeGreaterThan(startFullness)
  expect(r.eaten).toBe(1)
  expect(r.stations[0]!.left).toBe(plates - 1)
  expect(r.events.filter(e => e.kind === 'meal')).toHaveLength(2)
})

test('a spoiled bite interrupts a streak, costs fullness and locks the next bite until recovery', () => {
  const r = new Round()
  perfect(r)
  perfect(r)
  expect(r.streak).toBe(2)
  until(r, () => rate(r.gauge) === 'stale')
  const before = r.fullness
  r.eat()
  advance(r, 0.7)
  expect(r.fullness).toBeCloseTo(before - spoiledLoss - digestion * 0.7)
  expect(r.spoiled).toBe(1)
  expect(r.streak).toBe(0)
  expect(r.canEat).toBe(false)
  expect(r.stations[0]!.left).toBe(0)
  advance(r, 1)
  expect(r.canEat).toBe(true)
})

test('empty trays wait for the chef to arrive, and standing still cannot sustain a round', () => {
  const r = new Round()
  for (let i = 0; i < plates; i++) perfect(r)
  expect(r.cleared).toBe(1)
  expect(r.near).toBe(-1)
  expect(r.managerState).toBe('alert')
  until(r, () => r.chefState === 'serving', 25)
  expect(r.delivery).toBe(0)
  expect(distance(r.chef, counters[0]!)).toBeLessThan(1.8)
  expect(r.stations[0]!.left).toBe(0)
  expect(r.danger).toBe(true)
  advance(r, serviceTime + 0.02)
  expect(r.stations[0]!.left).toBe(plates)
  expect(r.events.some(e => e.kind === 'refill')).toBe(true)
  expect(r.stations[0]!.gold).toBe(true)
  advance(r, 80)
  expect(r.catches).toBeGreaterThan(0)
  expect(r.outcome).toBe('starved')
  expect(r.fullness).toBe(0)
})

test('an expiring dessert cancels a stack, makes you sick and waits for a new delivery', () => {
  const r = new Round()
  visit(r, 7.25, 6.14)
  const tray = r.stations[2]!
  dropLayer(r)
  expect(r.dessert.placed).toBe(1)
  tray.freshLeft = 0.4
  advance(r, 0.42)
  expect(tray.spoiled).toBe(true)
  expect(r.dessert.placed).toBe(0)
  expect(r.events.filter(e => e.kind === 'spoils')).toHaveLength(1)
  r.eat()
  expect(r.swing?.grade).toBe('stale')
  advance(r, 0.7)
  expect(r.sick).toBeGreaterThan(0)
  expect(tray.tasted).toBe(false)
  expect(tray.left).toBe(2)
  r.fullness = 75
  until(r, () => r.chefState === 'fetching', 28)
  expect(r.delivery).toBe(2)
  until(r, () => r.chefState === 'delivering')
  expect(r.chef.z).toBeLessThan(-8)
  until(r, () => r.chefState === 'serving')
  advance(r, 0.5)
  expect(r.serviceProgress).toBeGreaterThan(0)
  expect(tray.spoiled).toBe(true)
  until(r, () => tray.cycle === 1)
  expect(tray.spoiled).toBe(false)
  expect(tray.left).toBe(plates)
})

test('washing is optional, takes time and doubles only successful meals until the boost expires', () => {
  const r = new Round()
  r.managerTimer = 90
  r.fullness = 56
  visit(r, 10.52, 6.14)
  visit(r, 10.52, -2.8)
  visit(r, sink.x, -10.5)
  expect(r.atSink).toBe(true)
  r.eat()
  advance(r, washTime / 2, { x: -1, z: 0 })
  expect(r.boost).toBe(0)
  expect(r.washing).toBeGreaterThan(0)
  r.dash(still)
  expect(r.dashLeft).toBe(0)
  advance(r, washTime / 2 + 0.03)
  expect(r.boost).toBeCloseTo(boostTime, 1)
  r.eat()
  expect(r.washing).toBe(0)
  visit(r, 10.55, -6.13)
  visit(r, 7.25, -6.13)
  bites(r, 1)
  expect(r.events).toContainEqual(expect.objectContaining({ kind: 'meal', boosted: true, amount: (6 + dessertBonus) * 2 }))
  advance(r, boostTime)
  expect(r.boost).toBe(0)
  expect(r.washWait).toBeGreaterThan(0)
  bites(r, 1)
  expect(r.events).toContainEqual(expect.objectContaining({ kind: 'meal', boosted: false, amount: 6 + dessertBonus }))
  advance(r, washCooldown - boostTime)
  expect(r.washWait).toBe(0)
})

test('a full player walks slower but can still reach the sink or dash away', () => {
  const light = new Round()
  const heavy = new Round()
  heavy.fullness = 99
  const right = { x: 1, z: 0 }
  for (const r of [light, heavy]) advance(r, 0.7, right)
  expect(heavy.player.x / light.player.x).toBeLessThan(0.55)
  const start = heavy.player.x
  heavy.dash(right)
  advance(heavy, 0.24)
  expect(heavy.player.x - start).toBeGreaterThan(3.35)
  visit(heavy, 10.5, 6.14)
  visit(heavy, 10.5, 0)
  visit(heavy, 10.5, -6.2)
  visit(heavy, 10.6, -10.4)
  expect(heavy.atSink).toBe(true)
})

test('stack cake twice for a perfect bite, leave to abandon a stack, miss to lose a streak', () => {
  const r = new Round()
  visit(r, 7.25, 6.14)
  dropLayer(r)
  expect(r.dessert.placed).toBe(1)
  expect(r.eaten).toBe(0)
  advance(r, 0.86, { x: -1, z: 0 })
  expect(r.dessert.reserved).toBe(false)
  visit(r, 7.25, 6.14)
  bites(r, 1)
  expect(r.perfects).toBe(1)
  expect(r.events).toContainEqual(expect.objectContaining({ kind: 'meal', amount: 6 + dessertBonus }))
  dropLayer(r)
  for (let i = 0; i < 4; i++) r.eat()
  advance(r, 0.8)
  expect(r.eaten).toBe(1)
  expect(r.stations[2]!.left).toBe(plates - 1)
  expect(r.dessert.placed).toBe(0)
  expect(r.streak).toBe(0)
})

test('an off-center layer breaks at the edge and narrows the faster final drop', () => {
  for (const side of [-1, 1]) {
    const r = new Round()
    visit(r, 7.25, 6.14)
    const stack = r.dessert
    until(r, () => Math.abs(stack.x - side * .35) < .01)
    const x = stack.x
    r.eat()
    advance(r, .08)
    expect(stack.x).toBe(x)
    expect(r.canEat).toBe(false)
    r.eat()
    until(r, () => r.canEat)
    expect(stack.top.width).toBeCloseTo(1 - Math.abs(x))
    expect(stack.top.x).toBeCloseTo(x / 2)
    const start = stack.x
    advance(r, .1)
    expect(Math.abs(stack.x - start)).toBeGreaterThan(.2)
    // Wait for the return pass. A centered second layer cannot restore the lost edge.
    advance(r, 1.7)
    dropLayer(r)
    expect(r.swing?.grade).toBe('bite')
    advance(r, biteDuration)
    expect(r.eaten).toBe(1)
    expect(r.perfects).toBe(0)
  }
})

test('manager warns, then catches an idle player or gets stunned by a counter-dash', () => {
  for (const dodge of [false, true]) {
    const r = new Round()
    r.managerTimer = 0
    until(r, () => r.managerState === 'windup', 12)
    const before = r.fullness
    if (dodge) r.dash(still)
    advance(r, 1.05)
    expect(r.catches).toBe(dodge ? 0 : 1)
    expect(r.fullness).toBeCloseTo(before - (dodge ? 0 : managerLoss) - digestion * 1.05, 1)
    if (dodge) {
      expect(r.managerState).toBe('stunned')
      expect(r.escapes).toBe(1)
      r.dash(still)
      expect(r.dashLeft).toEqual(0)
      advance(r, dashCooldown)
      expect(r.cooldown).toBe(0)
    }
  }
})

test('the chef restocks independently while the manager chases', () => {
  const r = new Round()
  r.managerTimer = 0
  until(r, () => r.managerState === 'chase')
  for (const [index, tray] of r.stations.entries()) if (index !== r.near) tray.freshLeft = step
  advance(r, 0.1)
  expect(r.danger).toBe(true)
  perfect(r)
  expect(r.freshPlates).toBe(2)
  expect(r.delivery).toBe(1)
  expect(r.danger).toBe(true)
  until(r, () => r.stations[1]!.cycle === 1, 8)
  expect(r.freshPlates).toBe(5)
})

test('movement slides around counters and stays inside even at maximum size', () => {
  for (const radius of [0.32, 0.51, 1.1]) {
    const p: Point = { x: 0, z: 6.35 }
    let nearest = Infinity
    for (let i = 0; i < 5000; i++) {
      p.x += 0.14 * Math.sin(i * 0.021)
      p.z -= 0.14 * Math.cos(i * 0.015)
      constrain(p, radius)
      for (const c of counters) nearest = Math.min(nearest, edgeDistance(p, c))
      nearest = Math.min(nearest, hall.x - Math.abs(p.x), hall.z - Math.abs(p.z))
    }
    expect(nearest).toBeGreaterThanOrEqual(radius - 1e-8)
  }
  const r = new Round()
  advance(r, 0.6, { x: 0, z: -1 })
  expect(edgeDistance(r.player, counters[0]!)).toBeCloseTo(r.radius)
  advance(r, 0.8, { x: 1, z: -1 })
  expect(r.player.x).toBeGreaterThan(2)
})

test('win by moving between counters, then freeze the final time and stats', () => {
  const r = new Round()
  bites(r)
  visit(r, 7.2, 6.14)
  bites(r, 2)
  until(r, () => r.managerState === 'windup', 6)
  r.dash(still)
  advance(r, 0.38)
  visit(r, 3.65, 5.94)
  visit(r, 3.65, -1.42)
  visit(r, 7.25, -1.42)
  bites(r)
  until(r, () => r.managerState === 'windup')
  r.dash({ x: -1, z: 0 })
  visit(r, 0, -1.42)
  bites(r, 2)
  visit(r, -7.25, -1.42)
  until(r, () => r.near === 3 && !r.stations[3]!.spoiled, 8)
  bites(r)
  expect(r.outcome).toBe('burst')
  expect(r.stars).toEqual([true, true, false])
  expect(r.events.some(e => e.kind === 'meal' && e.fullMenu)).toBe(false)
  expect(r.fullness).toBe(100)
  expect(r.cleared).toBeGreaterThanOrEqual(3)
  expect(r.escapes).toBeGreaterThanOrEqual(1)
  const time = r.time
  advance(r, 5)
  expect(r.time).toBe(time)
  expect(r.events.filter(e => e.kind === 'burst')).toHaveLength(1)
})

test('earn three stars by tasting all six dishes and dodging the manager in one round', () => {
  const r = new Round()
  bites(r, 2)
  visit(r, -6.7, 6.14)
  bites(r, 2)
  r.dash({ x: 1, z: 0 })
  visit(r, 6.55, 6.14)
  bites(r, 1)
  until(r, () => r.managerState === 'windup', 6)
  r.dash(still)
  advance(r, 0.38)
  visit(r, 3.65, 5.94)
  visit(r, 3.65, -1.5)
  visit(r, 7.05, -1.5)
  bites(r, 2)
  visit(r, 0, -1.5)
  bites(r, 1)
  until(r, () => r.managerState === 'windup')
  r.dash({ x: -1, z: 0 })
  visit(r, -6.95, -1.5)
  bites(r, 2)
  visit(r, -3.65, -1.5)
  visit(r, -3.65, 1.44)
  visit(r, -7, 1.44)
  bites(r, 1)
  until(r, () => r.managerState === 'windup')
  r.dash({ x: 1, z: 0 })
  visit(r, 0, 1.44)
  until(r, () => r.near === 0 && !r.stations[0]!.spoiled, 6)
  bites(r, 2)
  expect(r.catches).toBe(0)
  expect(r.escapes).toBeGreaterThanOrEqual(1)
  expect(r.stars).toEqual([true, true, true])
  expect(r.events.filter(e => e.kind === 'meal' && e.fullMenu)).toHaveLength(1)
})

test('running out of food, getting caught and eating spoiled food have distinct endings', () => {
  const hungry = new Round()
  hungry.managerTimer = 60
  advance(hungry, 45)
  const caught = new Round()
  advance(caught, 45)
  const spoiled = new Round()
  perfect(spoiled)
  perfect(spoiled)
  until(spoiled, () => rate(spoiled.gauge) === 'stale')
  spoiled.fullness = spoiledLoss
  spoiled.eat()
  advance(spoiled, biteDuration)
  expect([hungry.loss, caught.loss, spoiled.loss]).toEqual(['hungry', 'caught', 'spoiled'])
  for (const game of [hungry, caught, spoiled]) {
    expect(game.outcome).toBe('starved')
    expect(game.fullness).toBe(0)
    expect(game.stars).toEqual([false, false, false])
    expect(game.events.filter(e => e.kind === 'starved')).toHaveLength(1)
  }
})

test('regulars take fresh food to their booths and always leave a plate', () => {
  const r = new Round()
  r.managerTimer = 60
  r.fullness = 90
  // Isolate the regulars from spoilage and restocks for this round.
  for (const tray of r.stations) tray.freshLeft = 120
  const bear = r.customers[0]!
  const rabbit = r.customers[1]!
  const home = { x: bear.x, z: bear.z }
  until(r, () => bear.carrying >= 0)
  expect(bear.carrying).toBe(3)
  expect(distance(bear, home)).toBeGreaterThan(3)
  expect(r.events).toContainEqual({ kind: 'pickup', index: 3, gold: true })
  expect(r.stations[3]!).toMatchObject({ gold: false, left: 2, tasted: false })
  until(r, () => bear.carrying < 0)
  expect(distance(bear, home)).toBeLessThan(0.25)
  until(r, () => rabbit.carrying >= 0)
  expect(rabbit.carrying).toBe(4)
  for (let i = 0; i < 40 / step; i++) {
    r.tick(still)
    if (r.stations.some(s => s.left < 1)) throw Error('Guest emptied a tray')
  }
  expect(r.eaten).toBe(0)
  expect(r.stations.some(s => s.left === 1)).toBe(true)
})

test('winning the race pays once, including a stack started just before pickup', () => {
  const r = new Round('pancakes')
  const rabbit = r.customers[1]!
  until(r, () => rabbit.reach > 0.2)
  expect(rabbit.targetIndex).toBe(5)
  // Step into range from the other side of the counter.
  Object.assign(r.player, { x: 7.25, z: -5.9 })
  advance(r, step)
  dropLayer(r)
  advance(r, 0.42)
  expect(rabbit.reach).toBe(1)
  expect(r.stations[5]!.left).toBe(3)
  dropLayer(r)
  advance(r, 0.23)
  expect(r.stations[5]!.gold).toBe(true)
  advance(r, 0.45)
  expect(r.stations[5]!).toMatchObject({ gold: false, left: 2 })
  expect(r.events).toContainEqual(expect.objectContaining({ kind: 'meal', amount: 6 + dessertBonus + goldBonus, gold: true }))
  bites(r, 1)
  expect(r.events.filter(e => e.kind === 'meal' && e.gold)).toHaveLength(1)
})

test('the manager evicts on strike three even with fullness left', () => {
  const r = new Round()
  r.fullness = 95
  r.managerTimer = 0
  until(r, () => !!r.outcome, 60)
  expect(r.catches).toBe(catchLimit)
  expect(r.fullness).toBeGreaterThan(0)
  expect(r.loss).toBe('evicted')
  expect(r.outcome).toBe('evicted')
  expect(r.stars).toEqual([false, false, false])
  expect(r.events.filter(e => e.kind === 'evicted')).toHaveLength(1)
  expect(new Round().catches).toBe(0)
})
