import { makeMixer } from './sound/channel'
import { effect, type Cue } from './sound/effects'
import { warmInstruments } from './sound/instruments'
import { scoreBeat } from './sound/score'

export type { Cue }
export type SoundMode = 'menu' | 'play' | 'chase' | 'pause' | 'end'

const cooldown: Partial<Record<Cue, number>> = {
  hover: 0.065, step: 0.085, ready: 0.28, low: 1.05, refill: 0.35,
  scrub: 0.92, clean: 0.32, spoils: 0.65, serve: 0.2, select: 0.055,
}
const foreground = new Set<Cue>(['start', 'perfect', 'bite', 'catch', 'stale', 'alert', 'windup', 'pop', 'clean'])
const controls = new Set<Cue>(['hover', 'click', 'pause', 'resume', 'start', 'select'])

export class Sound {
  private context?: AudioContext
  private mixer?: ReturnType<typeof makeMixer>
  private modeName: SoundMode = 'menu'
  private muted = false
  private hasMusic = true
  private unlocked = false
  private audible = false
  private next = 0
  private tick = 0
  private opening = 0
  private timer?: number
  private last: Partial<Record<Cue, number>> = {}

  constructor() {
    warmInstruments()
  }

  /** Call synchronously from a key or pointer gesture. No autoplay on page load. */
  unlock() {
    if (!this.unlocked) {
      this.unlocked = true
      document.addEventListener('visibilitychange', this.sync)
    }
    this.sync()
    if (this.context && this.audible && this.context.state !== 'running') {
      void this.context.resume().catch(() => {})
    }
  }

  mute(on: boolean) {
    this.muted = on
    this.sync()
  }

  music(on: boolean) {
    this.hasMusic = on
    this.sync()
  }

  mode(mode: SoundMode) {
    if (mode === this.modeName) return
    if (this.mixer && this.context && this.audible) {
      if (mode === 'pause') this.mixer.fx.stop(0.035)
      else if (this.modeName === 'pause') this.mixer.fx.level.gain.setTargetAtTime(1, this.context.currentTime, 0.005)
    }
    this.modeName = mode
    if (mode === 'end') {
      // Let quick retries hear a different eight-bar phrase.
      this.opening = (this.opening + 1) % 4
      this.tick = this.opening * 8 * 8
    }
    this.sync()
  }

  play(cue: Cue, streak = 1) {
    if (!this.audible || !this.context || !this.mixer) return
    const ui = controls.has(cue)
    if (!ui && this.modeName === 'pause') return
    const now = this.context.currentTime
    if (now - (this.last[cue] ?? -Infinity) < (cooldown[cue] ?? 0)) return
    this.last[cue] = now
    if (foreground.has(cue)) {
      const duck = this.mixer.duck.gain
      duck.cancelScheduledValues(now)
      duck.setTargetAtTime(0.6, now, 0.032)
      duck.setTargetAtTime(1, now + 0.34, 0.14)
    }
    // A first clear can trigger both sounds on the same frame.
    const wait = cue === 'alert' && now - (this.last.empty ?? -Infinity) < 0.1 ? 0.275 : 0
    effect(ui ? this.mixer.ui : this.mixer.fx, cue, now + 0.003 + wait, streak)
  }

  private sync = () => {
    if (!this.unlocked) return
    const enabled = !this.muted && !document.hidden
    if (enabled && !this.context && typeof AudioContext !== 'undefined' && typeof AudioBuffer !== 'undefined') {
      try {
        this.context = new AudioContext({ latencyHint: 'interactive' })
        this.mixer = makeMixer(this.context)
      } catch {
        // Browsers may disable audio or exhaust their device/context limit.
        void this.context?.close()
        this.context = undefined
        return
      }
    }
    if (!this.context || !this.mixer) return
    const now = this.context.currentTime
    const { fx, ui, master, score } = this.mixer
    if (enabled !== this.audible) {
      this.audible = enabled
      master.gain.setTargetAtTime(enabled ? 0.84 : 0, now, 0.005)
      if (enabled) {
        fx.level.gain.setTargetAtTime(1, now, 0.005)
        ui.level.gain.setTargetAtTime(1, now, 0.005)
      } else {
        this.last = {}
        fx.stop(0.025)
        ui.stop(0.025)
      }
    }

    if (!enabled || !this.hasMusic || this.modeName === 'pause' || this.modeName === 'end') {
      if (this.timer !== undefined) {
        window.clearInterval(this.timer)
        this.timer = undefined
        score.stop(enabled ? 0.15 : 0.025)
      }
      return
    }

    if (this.timer === undefined) {
      score.level.gain.setTargetAtTime(0.62, now, 0.025)
      this.next = now + 0.012
      this.plan()
      this.timer = window.setInterval(this.plan, 40)
    }
  }

  // JS only queues notes. The audio clock handles their precise onset and release.
  private plan = () => {
    const mode = this.modeName
    if (!this.context || !this.mixer || mode === 'pause' || mode === 'end') return
    const now = this.context.currentTime
    this.next = Math.max(this.next, now + 0.003)
    while (this.next < now + 0.15) {
      this.next += scoreBeat(this.mixer.score, mode, this.tick++, this.next)
    }
  }

  dispose() {
    document.removeEventListener('visibilitychange', this.sync)
    window.clearInterval(this.timer)
    this.timer = undefined
    void this.context?.close()
    this.context = undefined
    this.mixer = undefined
    this.unlocked = this.audible = false
    this.last = {}
  }
}
