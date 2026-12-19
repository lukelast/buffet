import { initDessert, drawDessert } from './dessert'
import { drops } from '../game/dessert'
import { clamp, counters, type Point } from '../game/map'
import { contact, biteDuration, plates, streakTime, spoiledLoss, managerLoss, catchLimit, dessertBonus, goldBonus, dashCooldown, boostTime, washTime, type Event, type Round } from '../game/round'
import { quad, star } from '../art/kit'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T
export const show = (id: string, visible: boolean) => { el(id).hidden = !visible }
const percent = (n: number) => (n * 100).toFixed(3) + '%'
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
export function clock(seconds: number, precise = false) {
  const d = Math.floor(seconds * 100)
  const timer = Math.floor(d / 6000) + ':' + String(Math.floor(d / 100) % 60).padStart(2, '0')
  return precise ? timer + '.' + String(d % 100).padStart(2, '0') : timer
}

function punch(id: string, amplitude = 0.14) {
  if (reducedMotion) return
  el(id).animate([{ scale: 1 }, { scale: 1 + amplitude, offset: 0.25 }, { scale: 0.97, offset: 0.72 }, { scale: 1 }], { duration: 340 })
}

function write(id: string, value: string) {
  const node = el(id)
  if (node.textContent !== value) node.textContent = value
}

// Tapered speed lines around the edge only. Draw once and drive them from
// swing age so pausing also freezes the push into the bite.
function paintRush() {
  const c = el<HTMLCanvasElement>('rush').getContext('2d')!
  c.translate(512, 384)
  c.scale(1, .75)
  for (let i = 0; i < 84; i++) {
    c.rotate(Math.PI / 42)
    const start = 294 + (i * 73) % 201
    const width = i % 3 ? 10 : 24
    const tint = c.createLinearGradient(start, 0, 720, 0)
    tint.addColorStop(0, '#fff6b000')
    tint.addColorStop(.47, i % 3 ? '#fffbdfca' : '#ffc42cba')
    tint.addColorStop(1, '#ffffee')
    c.fillStyle = tint
    c.beginPath()
    c.moveTo(start, 0)
    c.lineTo(740, width)
    c.lineTo(740, -width)
    c.fill()
  }
}

export class Hud {
  private lastCounter = -1
  private toastLeft = 0
  private mapClock = 0
  private hint = ''
  private hintLeft = 0
  private sparkles: HTMLElement[] = []
  private icons = counters.map(c => {
    const img = new Image()
    img.src = new URL(`../icons/${c.dish}.png`, import.meta.url).href
    return img
  })
  private map = el<HTMLCanvasElement>('map').getContext('2d')!
  private toast = el('toast')

  constructor() {
    initDessert()
    if (!reducedMotion) paintRush()
    for (let i = 0; i < 4; i++) {
      const spark = document.createElement('div')
      spark.className = 'reward'
      el('hud').append(spark)
      this.sparkles.push(spark)
    }
  }

  reset() {
    this.lastCounter = -1
    this.mapClock = this.hintLeft = this.toastLeft = 0
    this.toast.replaceChildren()
    el('shine').getAnimations().forEach(a => a.cancel())
    show('rush', false)
    el('flash').getAnimations().forEach(a => a.cancel())
    this.sparkles.forEach(star => star.getAnimations().forEach(a => a.cancel()))
    show('manager-pin', false)
    el('timing').hidden = true
  }

  private reward() {
    if (reducedMotion) return
    const box = el('fullness').getBoundingClientRect()
    const x = box.x + box.width / 2 - innerWidth * 0.5
    const y = box.y + box.height / 2 - innerHeight * 0.48
    this.sparkles.forEach((spark, i) => {
      const bend = Math.min(innerWidth * .26, 143) + 10 * i
      spark.animate([
        { translate: '-2em 0', opacity: 0, scale: .4, rotate: '-60deg' },
        { translate: -bend + 'px -2em', opacity: 1, scale: 1.33, offset: .3 },
        { translate: (x * .52 - bend * .54) + 'px ' + y * .43 + 'px', scale: .95, offset: .67 },
        { translate: x + 'px ' + y + 'px', opacity: 1, scale: .58, rotate: '95deg' },
      ], { duration: 335, delay: 76 + i * 39, easing: 'ease-in' })
    })
    el('shine').animate([{ translate: '-120% 0' }, { translate: '370% 0' }], { duration: 300, delay: 311 })
    el('fullness').animate([{ scale: 1 }, { scale: 1.32, color: '#fff372' }, { scale: 1 }],
      { duration: 258, delay: 345 })
  }

  private message(text: string, sub: string, style = '', duration = 0.9) {
    const meal = style.startsWith('meal')
    this.toast.className = style
    this.toast.textContent = text
    if (meal) {
      const title = document.createElement('strong')
      title.textContent = text
      this.toast.replaceChildren(title)
    }
    if (sub) {
      const em = document.createElement('em')
      em.textContent = sub
      this.toast.append(em)
    }
    this.toastLeft = duration
    if (!reducedMotion) {
      this.toast.getAnimations().forEach(a => a.cancel())
      if (meal) {
        this.toast.animate([
          { scale: .34, rotate: '-10deg' }, { scale: 1.17, rotate: '3deg', offset: .35 },
          { scale: .95, rotate: '-2deg', offset: .69 }, { scale: 1, rotate: '0deg' },
        ], { duration: 283, easing: 'ease-out' })
        this.toast.querySelector('em')!.animate([
          { scale: 0 }, { scale: 1.22, offset: .63 }, { scale: 1 },
        ], { delay: 44, duration: 204, fill: 'backwards' })
        return
      }
      this.toast.animate([
        { scale: 0.42, rotate: '-11deg' }, { scale: 1.23, rotate: '4deg', offset: 0.44 },
        { scale: 1, rotate: '0deg' },
      ], { duration: 300, easing: 'ease-out' })
    }
  }

  private flash(color: string, strength: number) {
    if (reducedMotion) return
    const f = el('flash')
    f.style.background = color
    f.animate([{ opacity: strength }, { opacity: 0 }], { duration: 420, easing: 'ease-out' })
  }

  event(event: Event) {
    switch (event.kind) {
      case 'stack':
        punch('drop-count', 0.15)
        break
      case 'swing':
        punch('bite-key')
        break
      case 'meal': {
        const { grade, amount, cleared, fullMenu } = event
        if (grade === 'miss') {
          const dish = counters[event.index]!.dish
          const dessert = dish === 'cake' || dish === 'pancakes'
          this.message(dessert ? 'Dropped it!' : 'Miss!', dessert ? 'Line up the arrow' : 'Aim for green', 'ouch', 0.69)
        } else if (grade === 'stale') {
          this.message('Blech!', 'Spoiled  −' + spoiledLoss + '%', 'ouch', 1.21)
          this.flash('#b2df41', 0.29)
        } else {
          const perfect = grade === 'perfect'
          const extra = fullMenu ? 'All 6 tasted!  ' : cleared ? 'Tray cleared!  ' : ''
          const title = event.gold ? 'Gold plate!' : perfect ? 'Perfect!' : 'Yum!'
          const style = event.gold ? 'special' : event.boosted ? 'clean' : ''
          this.message(title, extra + (event.boosted ? '2×  ' : '') + '+' + amount + '%', 'meal ' + style, .82)
          if (event.gold) this.flash('#ffdc22', 0.21)
          if (fullMenu) punch('map')
          this.reward()
          punch('combo')
          if (perfect && !event.gold) this.flash('#ffe684', 0.12)
        }
        punch('belly')
        break
      }
      case 'far':
        this.hintLeft = 1.25
        this.hint = 'Get closer to the food!'
        punch('hint')
        break
      case 'caught':
        this.message(event.catches === catchLimit ? 'Banned!' : 'Caught!',
          event.catches === catchLimit ? 'Three strikes!' : '−' + managerLoss + '%', 'ouch', 1.14)
        punch('strikes')
        this.flash('#f21d37', 0.44)
        punch('belly')
        break
      case 'escape':
        this.message('Escaped!', '', '', 0.89)
        break
      case 'clean':
        this.message('Squeaky clean!', '2× fullness for ' + boostTime + 's', 'clean', 1.32)
        this.flash('#5ffff8', 0.24)
        punch('boost')
        break
      case 'ready':
        punch('track', 0.082)
        break
      case 'dash':
        punch('dash-status')
        break
    }
  }

  pop(win: boolean) {
    this.message(win ? 'POP!' : 'Poof!', '', win ? 'victory' : 'victory ouch', 1.23)
    this.flash(win ? '#fff9c2' : '#ffffff', win ? 0.88 : 0.42)
  }

  private counters(game: Round) {
    const index = game.near
    const visible = index >= 0 && !game.outcome
    show('timing', visible)
    if (!visible) return
    const label = el('bite-label')
    const station = game.stations[index]!
    const special = station.gold && !game.swing
    show('gold-bite', special)
    if (special) write('gold-bite', '+' + goldBonus + '%')
    el('timing').classList.toggle('special', special)
    show('toxic', station.spoiled)
    show('track', !game.stacking && !station.spoiled)
    show('stack-track', game.stacking)
    show('drop-count', game.stacking)
    show('stock', !game.stacking)
    show('bite-key', !station.spoiled)
    if (index !== this.lastCounter) {
      this.lastCounter = index
      label.querySelector('img')!.src = this.icons[index]!.src
      label.querySelector('span')!.textContent = counters[index]!.name
    }
    const count = station.left
    for (let i = 0; i < plates; i++) el('stock').children[i]!.classList.toggle('used', i >= count)
    el('timing').classList.toggle('locked', !game.canEat)
    if (station.spoiled) return
    const soon = station.freshLeft <= 4
    const key = el('bite-key')
    const resolving = game.stacking && !!game.swing
    key.classList.toggle('result', resolving)
    show('drop-help', game.stacking && !resolving)
    show('bite-help', !game.stacking || resolving)
    el('bite-help').classList.toggle('soon', soon && !game.stacking)
    if (game.stacking) {
      const { placed } = game.dessert
      const missed = game.swing?.grade === 'miss'
      const status = resolving ? (missed ? 'Miss!' : 'Stacked!') : 'Drop ' + (placed + 1) + ' of ' + drops
      write('drop-count', status + (soon ? ' • ' + Math.ceil(station.freshLeft) + 's!' : ''))
      el('drop-count').classList.toggle('soon', soon)
      if (resolving) write('bite-help', missed ? 'Try again!' : '+' + dessertBonus + '% stack bonus')
      drawDessert(game.dessert, counters[index]!.dish === 'cake', game.swing?.age ?? 0, reducedMotion)
      return
    }
    write('bite-help', soon ? 'Spoils in ' + Math.ceil(station.freshLeft) + 's!' : 'Bite in the green')
    const { cursor, center, good, gold, stale, staleLeft } = game.gauge
    const track = (id: string, x: number, w: number) => {
      const style = el(id).style
      style.width = percent(w)
      style.left = percent(x)
    }
    track('fresh', center - good, good * 2)
    track('perfect', center - gold, gold * 2)
    track('rotten', staleLeft ? 0 : 1 - stale, stale)
    el('rotten').classList.toggle('left', staleLeft)
    show('rotten', stale > 0)
    el('needle').style.left = percent(cursor)
  }

  private radar(game: Round, yaw: number) {
    const c = this.map
    const x = (p: Point) => 190 + p.x * 12.4
    const y = (p: Point) => 155 + p.z * 10.75
    c.clearRect(0, 0, 396, 294)
    quad(c, 0, 0, 396, 294, 38, '#261b33')
    quad(c, 7, 7, 382, 280, 32, '#fff4ca')
    quad(c, 12, 12, 372, 270, 26, '#533644')
    c.textAlign = 'center'
    quad(c, 276, 16, 99, 48, 21, game.washWait ? '#5d7881' : '#00b9cf')
    c.fillStyle = '#ffffff'
    c.font = '34px "Lilita One"'
    c.fillText(game.washWait ? Math.ceil(game.washWait) + 's' : '2×', 326, 52)
    counters.forEach((p, i) => {
      const tray = game.stations[i]!
      const filled = tray.left > 0
      const bad = tray.spoiled && filled
      if (tray.gold) quad(c, x(p) - 42, y(p) - 26, 84, 52, 17, '#ffc419')
      quad(c, x(p) - 38, y(p) - 22, 76, 44, 14, bad ? '#ab43d3' : tray.gold ? '#fff777' : filled ? '#ffe5af' : '#745654')
      const icon = this.icons[i]!
      if (bad) {
        c.fillStyle = '#fff'
        c.font = '42px "Lilita One"'
        c.fillText('×', x(p), y(p) + 13)
      } else if (filled && icon.naturalWidth) c.drawImage(icon, x(p) - 26, y(p) - 26, 52, 52)
      if (game.delivery === i) quad(c, x(p) - 27, y(p) + 21, 54, 7, 4, '#60ffe8')
      if (game.stations[i]!.tasted) {
        star(c, x(p) + 31, y(p) - 15, 23, '#261b33', 5)
        star(c, x(p) + 31, y(p) - 15, 15.5, '#ffdc33', 5)
      }
    })
    for (const guest of game.customers) {
      if (guest.targetIndex === -1 && guest.carrying < 0) continue
      c.fillStyle = '#ffa8ea'
      c.strokeStyle = '#3e214a'
      c.lineWidth = 3
      c.beginPath()
      c.arc(x(guest.position), y(guest.position), 9, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
    if (game.danger) {
      c.fillStyle = '#ff2735'
      c.strokeStyle = '#fff'
      c.lineWidth = 4
      c.beginPath()
      c.arc(x(game.manager), y(game.manager), 16, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.textAlign = 'center'
      c.fillStyle = '#fff'
      c.font = '30px "Lilita One"'
      c.fillText('!', x(game.manager), y(game.manager) + 10)
    }
    c.save()
    c.translate(x(game.player), y(game.player))
    c.rotate(-yaw)
    c.beginPath()
    c.moveTo(0, -27)
    c.lineTo(19, 16)
    c.lineTo(0, 8)
    c.lineTo(-19, 16)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = 10
    c.strokeStyle = '#261b33'
    c.stroke()
    c.lineWidth = 5
    c.strokeStyle = '#fff'
    c.stroke()
    c.fillStyle = '#09f5d4'
    c.fill()
    c.restore()
  }

  update(game: Round, dt: number, yaw: number, pin: { x: number; y: number }) {
    this.hintLeft -= dt
    this.toastLeft -= dt
    this.mapClock -= dt
    const paused = !!game.outcome
    const swing = game.swing
    const rush = !reducedMotion && !paused && swing && (swing.grade === 'perfect' || swing.grade === 'bite')
    show('rush', !!rush)
    if (rush && swing) {
      const age = swing.age
      const amount = age < contact ? age / contact : 1 - (age - contact) / (biteDuration - contact)
      const style = el('rush').style
      style.opacity = String(amount * (swing.grade === 'perfect' ? .87 : .36))
      style.scale = String(1.48 - .48 * amount)
    }
    show('toast', this.toastLeft > 0)
    this.toast.style.opacity = String(clamp(this.toastLeft * 5))
    this.toast.style.marginTop = (Math.min(0, this.toastLeft - 0.52) * 1.55) + 'em'
    show('strikes', !!game.catches && !paused)
    if (game.catches) {
      const strikes = el('strikes')
      const last = game.catches === catchLimit - 1
      strikes.classList.toggle('last', last)
      strikes.setAttribute('aria-label', game.catches + ' of ' + catchLimit + ' catches')
      strikes.firstElementChild!.textContent = last ? 'Last chance!' : 'Catches'
      for (let i = 1; i <= catchLimit; i++) strikes.children[i]!.classList.toggle('marked', i <= game.catches)
    }
    show('combo', game.streak > 1 && !paused)
    if (game.streak > 1) {
      write('combo', game.streak + '× combo')
      el('combo').style.setProperty('--time', percent(game.streakLeft / streakTime))
    }
    const fullness = Math.min(game.outcome === 'burst' ? 100 : 99, Math.ceil(game.fullness))
    el('meter').setAttribute('aria-valuenow', String(fullness))
    el('fill').style.width = percent(game.fullness / 100)
    write('fullness', fullness + '%')
    el('belly').classList.toggle('low', fullness <= 12)
    el('belly').classList.toggle('nearly', fullness >= 90 && !paused)
    el('timer').querySelector('span')!.textContent = clock(game.time)
    this.counters(game)
    const touch = document.body.classList.contains('touch')
    const sink = game.atSink && !paused
    show('boost', game.boost > 0 && !paused)
    if (game.boost > 0) el('boost').querySelector('span')!.textContent = Math.ceil(game.boost) + 's'
    show('sink', sink)
    el('bite').classList.toggle('wash', sink)
    el('bite').classList.toggle('drop', game.stacking)
    el('bite').setAttribute('aria-label', sink ? 'Wash hands' : game.stacking ? 'Drop layer' : 'Bite')
    if (sink) {
      const busy = game.washing > 0 || game.washWait > 0
      el('sink').classList.toggle('busy', busy)
      el('sink').querySelector('span')!.textContent = game.washing ? 'Scrubbing…' : game.washWait ? 'Clean hands' : 'Wash hands'
      show('soap', game.washing > 0)
      el('soap').firstElementChild!.setAttribute('style', 'width:' + percent(1 - game.washing / washTime))
      el('tap-wash').querySelector('span')!.textContent = game.washing ? '' : game.washWait
        ? 'Ready in ' + Math.ceil(game.washWait) + 's' : (touch ? 'Tap the drop • ' : '') + '2× for ' + boostTime + 's'
    }
    show('hint', game.near < 0 && !sink && !paused)
    const washTip = game.washWait <= 0 && (game.player.x > 8.6 || game.eaten >= 3 && game.time < 13)
    const gold = game.stations.findIndex(s => s.gold)
    const hint = !game.freshPlates && game.delivery >= 0 ? 'Chef restocking ' + counters[game.delivery]!.name.toLowerCase() + '…'
      : this.hintLeft > 0 ? this.hint
      : gold >= 0 ? 'Gold plate • ' + counters[gold]!.name + ' +' + goldBonus + '%'
      : washTip ? 'Bathroom 2× • Top right on map' : game.eaten === 0 ? 'Find a buffet counter' : 'Grab another dish!'
    write('hint', hint)
    show('warning', (game.danger || fullness <= 12) && !paused)
    const urgent = game.managerState === 'windup' || game.managerState === 'pounce'
    write('warning', urgent ? (game.cooldown > 0 || game.sick > 0 ? 'Move!' : touch ? 'Dash!' : 'Shift to dash!') : game.managerState === 'alert' ? 'Manager spotted you!'
      : fullness <= 12 ? 'Eat now!' : 'Manager on your tail!')
    el('warning').classList.toggle('urgent', urgent)
    show('manager-pin', game.danger && !paused)
    const style = el('manager-pin').style
    if (game.danger) {
      const u = clamp(pin.x, 0.045, 0.955)
      const warning = el('warning').getBoundingClientRect()
      const nearLabel = u * innerWidth > warning.left - 18 && u * innerWidth < warning.right + 18
      const v = clamp(pin.y, nearLabel ? Math.max(0.15, (warning.bottom + 21) / innerHeight) : 0.1, 0.81)
      const angle = u === pin.x && v === pin.y ? 0 : Math.atan2(u - pin.x, pin.y - v)
      style.left = percent(u)
      style.top = percent(v)
      style.rotate = angle + 'rad'
      style.setProperty('--reverse', -angle + 'rad')
    }
    show('keys', !paused)
    show('touch', touch && !paused)
    show('map', !paused)
    for (const id of ['dash', 'dash-status']) {
      el(id).classList.toggle('wait', game.cooldown > 0)
      el(id).style.setProperty('--charge', percent(1 - game.cooldown / dashCooldown))
    }
    if (!paused && this.mapClock <= 0) {
      this.mapClock = 0.04
      this.radar(game, yaw)
    }
  }
}
