// Short mono samples are synthesized once, then pitched by the audio thread.
// This keeps rhythm and timbre independent of the render loop.
const rate = 24_000
const tau = Math.PI * 2
const { sin, exp } = Math
const random = () => Math.random() * 2 - 1

// A glottal pulse and a pair of crossfading formant banks make the cartoon
// mouth sounds. Each resonator has unity gain at the requested frequency.
function formant(hz: number, width: number) {
  const radius = exp(-Math.PI * width / rate)
  const a = 2 * radius * Math.cos(tau * hz / rate)
  const b = radius * radius
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return (x: number) => {
    const y = (1 - radius) * (x - x2) + a * y1 - b * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

function voice(sound: 'nom' | 'bleh' | 'hey') {
  const chef = sound === 'hey'
  const sour = sound === 'bleh'
  const nom = sound === 'nom'
  const lip = formant(chef ? 310 : 305, 186)
  const nose = formant(chef ? 2360 : 1000, 160)
  const mouth = formant(chef ? 560 : nom ? 710 : 820, 180)
  const throat = formant(chef ? 1830 : nom ? 1110 : 1270, 190)
  const top = formant(2680, 380)
  let phase = 0
  return (t: number) => {
    const rising = Math.min(1, t / 0.068)
    const falling = Math.min(1, Math.max(0, (t - 0.086) / 0.16))
    const pitch = chef ? 142 + 95 * rising - 99 * falling
      : sour ? 166 - 62 * falling + 14 * sin(116 * t) : 249 + 129 * rising - 125 * falling
    phase += (pitch + 4 * sin(47 * t)) / rate
    const breath = chef ? 0.045 + 0.55 * (1 - rising) : sour ? 0.33 : 0.026
    const pulse = (phase % 1) * 2 - 1 + random() * breath
    const closed = 1.15 * lip(pulse) + (chef ? 1.5 : 0.3) * nose(pulse)
    const open = 1.35 * mouth(pulse) + 1.08 * throat(pulse) + 0.68 * top(pulse)
    const jaw = nom ? Math.max(0, Math.min(1, (t - 0.043) / 0.03, (0.165 - t) / 0.044))
      : Math.min(1, rising * 1.6, (1 - falling) * 1.6)
    const amplitude = Math.min(1, rising * 3, (1 - falling) * 2)
    return Math.tanh(1.85 * (closed * (1 - jaw) + open * jaw)) * amplitude
  }
}

// The same rubbery pitch bend plays backwards as the raccoon shrinks.
function balloon(t: number) {
  const wobble = sin(48 * (t + 0.33))
  const phase = tau * (127 * t + 292 * t ** 3) + 1.47 * wobble
  return (sin(phase) + 0.26 * sin(2 * phase)) * (0.46 + 0.18 * wobble + 0.39 * t) * Math.min(1, t * 6)
}

function instruments() {
  const sample = (length: number, voice: (time: number) => number) => () => {
    const buffer = new AudioBuffer({ length: Math.ceil(rate * length), sampleRate: rate })
    const pcm = buffer.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) {
      const t = i / rate
      const fade = Math.min(1, t * 2500, (length - t) * 80)
      pcm[i] = voice(t) * fade
    }
    return buffer
  }

  let last = 0
  function hiss() {
    const white = random()
    const high = white - last
    last = white
    return high * 0.6
  }

  return {
    bass: sample(1.35, t => {
      const phase = tau * 87.31 * t - 0.45 * exp(-46 * t)
      const wire = 0.43 * sin(phase * 2.002) + 0.32 * sin(phase * 3.005) + 0.21 * sin(phase * 4.007)
      const pick = 0.17 * sin(phase * 5.01) + 0.125 * sin(phase * 7.03) + 0.09 * sin(phase * 11.06)
      return (0.58 * sin(phase) + wire * exp(-4 * t) + pick * exp(-12 * t)) * exp(-3.1 * t)
        * Math.min(1, t * 190) + random() * 0.077 * exp(-150 * t)
    }),
    keys: sample(1.15, t => {
      const phase = tau * 293.66 * t
      const bell = sin(2.001 * phase) * (0.29 + 1.14 * exp(-12 * t))
      const tine = 0.76 * sin(phase + bell) + 0.23 * sin(phase * 0.996 + 0.3)
      return (tine + 0.17 * sin(phase * 4.02) * exp(-19 * t) + 0.19 * sin(phase * 2.01))
        * exp(-3.45 * t) * Math.min(1, t * 340)
    }),
    mallet: sample(1.1, t => {
      const phase = tau * 523.25 * t
      const tremolo = 0.89 + 0.11 * sin(phase * 0.009)
      return (0.79 * sin(phase) + 0.38 * sin(phase * 3.97) * exp(-12 * t)
        + 0.15 * sin(phase * 7.17) * exp(-85 * t) + 0.12 * sin(phase * 2.008) * exp(-8 * t))
        * tremolo * exp(-4.6 * t)
    }),
    reed: sample(1, t => {
      const phase = tau * 392 * t + 0.13 * sin(tau * 5.3 * t) - 1.3 * exp(-40 * t)
      const harmonics = 0.34 * sin(phase * 3) + 0.2 * sin(phase * 5) + 0.13 * sin(phase * 7)
      return (0.74 * sin(phase) + 0.23 * sin(phase * 2) + harmonics * exp(-2.7 * t))
        * Math.min(1, t * 48) * exp(-3.4 * t)
    }),
    kick: sample(0.45, t =>
      0.93 * sin(tau * 58 * t - 9 * exp(-69 * t)) * exp(-14 * t) + random() * 0.15 * exp(-280 * t)),
    snare: sample(0.35, t => {
      const body = sin(tau * 186 * t - 1.2 * exp(-80 * t)) + 0.55 * sin(tau * 324 * t)
      return body * 0.45 * exp(-31 * t) + random() * 0.62 * exp(-21 * t)
    }),
    stick: sample(0.14, t =>
      (0.54 * sin(tau * 718 * t) + 0.31 * sin(tau * 1302 * t) + 0.32 * random()) * exp(-64 * t)),
    ride: sample(0.48, t =>
      (hiss() + 0.12 * sin(tau * 3212 * t) + 0.07 * sin(tau * 4599 * t)) * exp(-13 * t)),
    step: sample(0.13, t =>
      (0.5 * sin(tau * 165 * t - 7 * exp(-67 * t)) + random() * 0.21) * exp(-46 * t)
      + random() * 0.07 * exp(-38 * Math.abs(t - 0.043))),
    crunch: sample(0.3, t => {
      const crackle = sin(728 * t) + sin(244 * t) + 0.68 * sin(1137 * t)
      const crisp = random() * (0.1 + Math.max(0, crackle) ** 2 * 0.23)
      return crisp * exp(-17 * t)
    }),
    nom: sample(0.25, voice('nom')),
    bleh: sample(0.25, voice('bleh')),
    hey: sample(0.25, voice('hey')),
    inflate: sample(0.72, balloon),
    deflate: sample(0.9, t => balloon(0.72 - t * 0.8) * Math.min(1, t * 24)),
    noise: sample(1.5, random),
  }
}

const recipes = instruments()
export type Sample = keyof typeof recipes
const bank = new Map<Sample, AudioBuffer>()

export function soundBuffer(id: Sample) {
  const existing = bank.get(id)
  if (existing) return existing
  const buffer = recipes[id]()
  bank.set(id, buffer)
  return buffer
}

// Fill the cache in small idle tasks on the title screen. Early gestures and
// browsers without idle callbacks can generate just the sounds they need.
export function warmInstruments() {
  if (typeof requestIdleCallback !== 'function' || typeof AudioBuffer === 'undefined') return
  for (const id of Object.keys(recipes) as Sample[]) {
    if (!bank.has(id)) requestIdleCallback(() => soundBuffer(id))
  }
}

export const tuning = { bass: 41, keys: 62, mallet: 72, reed: 67 }
export type Instrument = keyof typeof tuning
