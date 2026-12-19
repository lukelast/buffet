import './style.css'
import { PCFShadowMap, WebGLRenderer } from 'three'
import { Stage } from './art/stage'
import { Round, step, poofAt, popAt, type Event } from './game/round'
import { Controls } from './game/controls'
import { Sound } from './sound'
import { clock, el, Hud, show } from './ui/hud'
import { drawLogo } from './ui/logo'
import { characters } from './actors'

type Mode = 'menu' | 'play' | 'paused' | 'ending' | 'result'
const pref = (key: string) => {
  try { return localStorage.getItem('buffet.' + key) } catch { return null }
}
function save(key: string, value: number) {
  try { localStorage.setItem('buffet.' + key, String(value)) } catch { /* Private browsing can disable storage. */ }
}

async function start() {
  const renderer = new WebGLRenderer({ canvas: el('world'), antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  let redraw = true
  renderer.domElement.addEventListener('webglcontextrestored', () => { redraw = true })
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(3600000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
    redraw = true
  }
  resize()
  window.addEventListener('resize', resize)
  await Promise.all(['120px Pacifico', '80px "Lilita One"', '900 46px "Nunito Variable"', '120px "Titan One"']
    .map(font => document.fonts.load(font)))
  drawLogo(el('logo'))
  const stage = new Stage(renderer)
  let selected = Math.trunc(Number(pref('character')))
  if (!characters[selected]) selected = 0
  const hud = new Hud()
  const sound = new Sound()
  const modal = el<HTMLDialogElement>('modal')
  let mode: Mode = 'menu'
  let help = false
  let muted = pref('mute') === '1'
  let music = pref('music') !== '0'
  let record = Number(pref('record')) || 0
  let medals = Number(pref('stars')) || 0
  let resultTime = 0
  let playedChimes = 0
  let game = new Round()
  let ending = 0
  let accumulated = 0
  let steps = 0
  let last = performance.now()
  const controls = new Controls(() => mode === 'play', () => game.eat(), () => game.dash(controls.input()))

  function setMode(next: Mode) {
    mode = next
    redraw = true
    document.body.dataset.mode = next
    controls.clear()
    show('welcome', next === 'menu')
    show('record', record > 0)
    el('record').querySelector('span')!.textContent = clock(record, true)
    el('medals').textContent = '★'.repeat(Math.min(3, Math.max(0, medals)))
    show('hud', next === 'play' || next === 'ending' || next === 'paused')
    show('settings', next !== 'ending' && next !== 'result')
    show('suspend', next === 'play')
    sound.mode(next === 'paused' ? 'pause' : next === 'play' ? (game.danger ? 'chase' : 'play')
      : next === 'menu' ? 'menu' : 'end')
    help = false
    modal.close()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  let openingLeft = true
  function begin() {
    game = new Round(openingLeft ? 'chicken' : 'pancakes')
    openingLeft = !openingLeft
    controls.clear(true)
    ending = accumulated = steps = 0
    hud.reset()
    stage.reset(game)
    setMode('play')
    sound.play('start')
    last = performance.now()
  }

  function openCard(instructions = false) {
    help = instructions
    const paused = mode === 'paused'
    const win = game.outcome === 'burst'
    show('guide', help)
    show('stats', !help && !paused)
    show('pause-sound', paused && !help)
    show('restart', !help && paused)
    show('help', !help && paused)
    show('quit', !help)
    show('dismiss', help || paused)
    const losses = {
      caught: ['Kicked out!', 'The manager caught you on an empty belly. Dash when he winds up!'],
      evicted: ['Banned!', 'Three catches and you’re out. Dash through the manager when the red lane appears.'],
      spoiled: ['Bad bite!', 'That last bite made you sick. Stay out of the purple zone.'],
      hungry: ['Too hungry!', 'You shrank away! Try the desserts for quick bites.'],
    } as const
    const [title, tip] = losses[game.loss]
    el('dialog-title').textContent = help ? 'How to play' : paused ? 'Paused' : win ? 'You popped!' : title
    el('primary').querySelector('span')!.textContent = paused ? 'Resume' : mode === 'menu' ? 'Play' : 'Play again'
    if (mode === 'result') {
      const pb = win && (!record || game.time < record)
      if (pb) {
        record = game.time
        save('record', game.time)
      }
      playedChimes = 0
      resultTime = 0
      show('awards', win)
      const earned = game.stars.filter(Boolean).length
      if (earned > medals) {
        medals = earned
        save('stars', earned)
      }
      game.stars.forEach((star, i) => {
        const box = el('awards').children[i]!
        box.classList.toggle('earned', star)
        box.setAttribute('aria-label', box.textContent + (star ? ' earned' : ' missed'))
      })
      el('stats').querySelector('p')!.textContent = win
        ? earned === 3 ? 'Three stars! You cleaned the place out.' : 'Earn all three stars in one feast!'
        : tip
      el('numbers').replaceChildren()
      const stats = [[clock(game.time, true), 'Time'], [game.eaten, 'Bites'], [game.perfects, 'Perfect'], [game.bestStreak + '×', 'Combo']]
      for (const [value, label] of stats) {
        const box = document.createElement('div')
        const strong = document.createElement('strong')
        strong.textContent = String(value)
        box.append(strong, String(label))
        el('numbers').append(box)
      }
      el('best').textContent = pb ? 'New best time!' : record ? 'Best time  ' + clock(record, true) : ''
    }
    if (!modal.open) modal.showModal()
    el('primary').focus({ preventScroll: true })
  }

  function pause() {
    if (mode !== 'play') return
    setMode('paused')
    sound.play('pause')
    openCard()
  }

  function resume() {
    setMode('play')
    sound.play('resume')
    last = performance.now()
  }

  function back() {
    if (help && mode === 'paused') openCard()
    else if (help || mode === 'result') setMode('menu')
    else if (mode === 'paused') resume()
    else pause()
  }

  function action(id: string, fn: () => void) {
    const button = el(id)
    button.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') sound.play('hover')
    })
    button.addEventListener('click', () => {
      sound.unlock()
      button.blur()
      fn()
      if (mode !== 'play' || id === 'audio' || id === 'music') sound.play('click')
    })
  }

  function audioSettings() {
    sound.mute(muted)
    sound.music(music)
    for (const id of ['audio', 'music']) {
      const off = id === 'audio' ? muted : !music
      const label = (off ? 'Unmute ' : 'Mute ') + (id === 'audio' ? 'sound' : 'music')
      for (const button of [el(id), el('pause-' + id)]) {
        button.title = label
        button.setAttribute('aria-label', label)
        button.classList.toggle('off', off)
      }
    }
  }

  audioSettings()
  function choose(direction: number) {
    selected = (selected + direction + characters.length) % characters.length
    const name = el('character')
    name.textContent = characters[selected]!.name
    name.parentElement!.dataset.character = characters[selected]!.id
    Array.from(el('choices').children).forEach((dot, i) => dot.classList.toggle('active', i === selected))
    stage.select(selected, direction)
    if (direction) {
      save('character', selected)
      sound.play('select')
    }
  }
  choose(0)
  action('previous', () => choose(-1))
  action('next', () => choose(1))
  for (const prefix of ['', 'pause-']) {
    action(prefix + 'audio', () => { muted = !muted; save('mute', +muted); audioSettings() })
    action(prefix + 'music', () => { music = !music; save('music', +music); audioSettings() })
  }
  action('start', begin)
  action('instructions', () => openCard(true))
  action('suspend', pause)
  action('help', () => openCard(true))
  action('restart', begin)
  action('dismiss', back)
  action('quit', () => setMode('menu'))
  action('primary', () => mode === 'paused' ? resume() : begin())
  show('fullscreen', !!document.fullscreenEnabled)
  action('fullscreen', () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    void change.catch(() => show('fullscreen', false))
  })
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement
    const name = on ? 'Exit full screen' : 'Full screen'
    el('fullscreen').setAttribute('aria-label', name)
    el('fullscreen').title = name
    el('fullscreen').querySelector('use')!.setAttribute('href', on ? '#shrink' : '#expand')
  })
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  modal.addEventListener('cancel', e => { e.preventDefault(); back() })
  window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
    if (mode === 'menu' && !modal.open && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)) {
      event.preventDefault()
      sound.unlock()
      choose(event.code === 'ArrowLeft' || event.code === 'KeyA' ? -1 : 1)
    } else if (event.code === 'Escape' && !modal.open) {
      event.preventDefault()
      pause()
    } else if ((event.code === 'Enter' || event.code === 'Space') && mode === 'menu' &&
      !modal.open && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      sound.unlock()
      begin()
    } else if (event.code === 'KeyM') {
      el('audio').click()
    }
  })

  function dispatch(event: Event) {
    stage.event(event, game)
    hud.event(event)
    switch (event.kind) {
      case 'swing':
        if (event.grade === 'miss') sound.play('miss')
        else if (event.grade !== 'stale') sound.play('toss', game.streak + 1)
        break
      case 'stack':
        sound.play('stack', event.layer * 2 - Number(!event.perfect))
        break
      case 'meal':
        if (event.grade === 'stale') sound.play('stale')
        if (event.grade === 'perfect' || event.grade === 'bite') sound.play(event.grade, game.streak)
        if (event.gold) sound.play('gold')
        else if (event.cleared || event.fullMenu) sound.play('empty')
        break
      case 'pickup':
        if (event.gold || event.index === game.near) sound.play('snag')
        break
      case 'far':
        sound.play('click')
        break
      case 'spoils':
        if (game.near === event.index) sound.play('spoils')
        break
      case 'serve':
      case 'scrub':
      case 'clean':
      case 'refill':
      case 'dash':
      case 'ready':
      case 'alert':
      case 'low':
      case 'escape':
        sound.play(event.kind)
        break
      case 'caught':
        sound.play('catch')
        break
    }
  }

  function update(dt: number) {
    controls.turn(dt)
    const movement = controls.input()
    accumulated += dt
    while (accumulated >= step && !game.outcome) {
      const lastManager = game.managerState
      game.tick(movement)
      if (game.managerState === 'windup' && lastManager !== game.managerState) sound.play('windup')
      for (const event of game.events) dispatch(event)
      game.events.length = 0
      accumulated -= step
    }
    // Every terminal outcome stops simulation and must advance to the results screen.
    if (game.outcome) {
      setMode('ending')
      sound.play(game.outcome === 'burst' ? 'burst' : 'starved')
      return
    }
    sound.mode(game.danger ? 'chase' : 'play')
    steps += dt * game.player.speed
    if (steps > 0.185) {
      steps %= 0.185
      if (game.dashLeft <= 0) sound.play('step')
    }
  }

  function endingFrame(dt: number) {
    const win = game.outcome === 'burst'
    const pop = win ? popAt : poofAt
    if (ending < pop && ending + dt >= pop) {
      hud.pop(win)
      if (win) sound.play('pop')
    }
    if (ending < pop + 0.22 && ending + dt >= pop + 0.22) sound.play(win ? 'win' : 'lose')
    ending += dt
    if (ending >= pop + 1.38) {
      setMode('result')
      openCard()
    }
  }

  setMode('menu')
  stage.reset(game)
  stage.play(game, 0, 0, 0, 0)
  stage.menu(0)
  show('boot', false)
  renderer.setAnimationLoop(now => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1))
    last = now
    if (mode === 'menu') {
      stage.menu(dt)
      return
    }
    if (mode === 'play') update(dt)
    if (mode === 'ending') endingFrame(dt)
    if (mode === 'result' && game.outcome === 'burst' && playedChimes < 3) {
      resultTime += dt
      if (resultTime >= 0.25 + playedChimes * 0.23) {
        if (game.stars[playedChimes]) sound.play('stack', playedChimes + 1)
        playedChimes++
      }
    }
    // The dialog animates in CSS. Leave the frozen 3D frame on screen until a resize.
    const frozen = mode === 'paused' || mode === 'result'
    if (frozen && !redraw) return
    redraw = false
    const delta = frozen ? 0 : dt
    const { yaw, tilt } = controls
    stage.play(game, delta, yaw, tilt, ending)
    if (mode !== 'result') hud.update(game, delta, yaw, stage.projectManager(game))
  })
}

start().catch(cause => {
  console.error(cause)
  el('boot').querySelector('span')!.textContent = 'Couldn’t open the diner. Check that WebGL 2 is available and reload.'
})
