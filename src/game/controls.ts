import { clamp } from './map'
import { el } from '../ui/hud'

export class Controls {
  private keys = new Set<string>()
  private stick: number | null = null
  private pointer: number | null = null
  private padX = 0
  private padY = 0
  private dragX = 0
  private dragY = 0
  private dragged = false
  private knob = el('stick').firstElementChild as HTMLElement
  yaw = 0
  tilt = 0

  constructor(active: () => boolean, eat: () => void, dash: () => void) {
    const world = el('world')
    const touch = () => {
      document.body.classList.add('touch')
      el('guide-bite').textContent = 'tap the burger'
      el('guide-input').textContent = 'Use the joystick to move, tap the bolt to dash and drag the view to turn.'
    }
    if (matchMedia('(pointer: coarse)').matches) touch()
    window.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') touch()
    }, true)
    window.addEventListener('keydown', event => {
      if (!active() || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.target instanceof HTMLButtonElement && event.code === 'Space') return
      this.keys.add(event.code)
      if (event.code === 'Space') event.preventDefault()
      if (event.repeat) return
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') dash()
      if (event.code === 'Space') eat()
    })
    window.addEventListener('keyup', event => this.keys.delete(event.code))

    world.addEventListener('contextmenu', event => event.preventDefault())
    world.addEventListener('pointerdown', event => {
      if (!active() || this.pointer !== null) return
      this.pointer = event.pointerId
      this.dragX = event.clientX
      this.dragY = event.clientY
      this.dragged = event.button !== 0
      world.setPointerCapture(event.pointerId)
    })
    world.addEventListener('pointermove', event => {
      if (this.pointer !== event.pointerId || !active()) return
      const dx = event.clientX - this.dragX
      const dy = event.clientY - this.dragY
      if (!this.dragged && Math.hypot(dx, dy) < 5) return
      this.yaw -= dx * 0.006
      this.tilt = clamp(this.tilt + dy * 0.009, -1.55, 1.03)
      this.dragged = true
      this.dragX = event.clientX
      this.dragY = event.clientY
    })
    world.addEventListener('pointerup', event => {
      if (event.pointerId !== this.pointer) return
      if (active() && !this.dragged) eat()
      this.pointer = null
    })
    world.addEventListener('lostpointercapture', () => { this.pointer = null })
    const pad = el('stick')
    const moveStick = (event: PointerEvent) => {
      if (this.stick !== event.pointerId) return
      const box = pad.getBoundingClientRect()
      const x = event.clientX - box.left - box.width / 2
      const y = event.clientY - box.top - box.height / 2
      const factor = Math.max(box.width / 3, Math.hypot(x, y))
      this.padX = x / factor
      this.padY = y / factor
      this.knob.style.translate = (this.padX * 70) + '% ' + (this.padY * 70) + '%'
    }
    pad.addEventListener('pointerdown', event => {
      if (!active()) return
      this.stick = event.pointerId
      pad.setPointerCapture(event.pointerId)
      moveStick(event)
    })
    pad.addEventListener('pointermove', moveStick)
    pad.addEventListener('lostpointercapture', () => this.resetStick())
    el('bite').addEventListener('pointerdown', () => { if (active()) eat() })
    el('dash').addEventListener('pointerdown', () => { if (active()) dash() })
  }

  private resetStick() {
    this.stick = null
    this.padX = this.padY = 0
    this.knob.style.translate = ''
  }

  clear(resetView = false) {
    this.keys.clear()
    this.resetStick()
    this.pointer = null
    if (resetView) this.yaw = this.tilt = 0
  }

  turn(dt: number) {
    this.yaw += (Number(this.keys.has('KeyQ')) - Number(this.keys.has('KeyE'))) * dt * 2.7
  }

  input() {
    const keys = this.keys
    const x = this.padX + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const z = this.padY + Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    return { x: x * cos + z * sin, z: -x * sin + z * cos }
  }
}
