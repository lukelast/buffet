import type { Channel } from './channel'
import type { Instrument } from './instruments'

export type Cue = 'hover' | 'click' | 'start' | 'step' | 'dash' | 'ready' | 'stack' | 'toss' | 'bite' | 'perfect'
  | 'miss' | 'stale' | 'empty' | 'alert' | 'windup' | 'catch' | 'escape' | 'low' | 'pop'
  | 'burst' | 'starved' | 'win' | 'lose' | 'pause' | 'resume' | 'refill'
  | 'snag' | 'gold' | 'scrub' | 'clean' | 'spoils' | 'serve' | 'select'

const reward = [65, 67, 69, 72, 74, 77, 79, 81, 84]

export function effect(out: Channel, cue: Cue, t: number, streak: number) {
  const roll = () => 0.91 + Math.random() * 0.18

  function riff(at: number, notes: number[], spacing: number, level: number, voice: Instrument = 'mallet') {
    notes.forEach((pitch, i) => {
      const pan = (i / Math.max(1, notes.length - 1) - 0.5) * 0.34
      out.note(at + i * spacing, voice, pitch, level, 0, pan)
    })
  }

  switch (cue) {
    case 'hover':
      out.hit(t, 'stick', 0.075, 1.3)
      out.note(t, 'keys', 79, 0.052, 0.035)
      break
    case 'click':
      out.hit(t, 'stick', 0.2, 0.84)
      out.glide(t, 410, 236, 0.18, 0.18)
      break
    case 'select':
      out.hit(t, 'stick', 0.134, 1.09)
      out.glide(t, 207 * roll(), 530, 0.177, 0.169)
      out.note(t + 0.056, 'keys', 65, 0.108, 0.102, -0.13)
      out.note(t + 0.068, 'mallet', 77, 0.139, 0.099, 0.16)
      break
    case 'start':
      out.whoosh(t, 260, 1880, 0.28, 0.26)
      riff(t, [65, 69, 72, 77], 0.066, 0.2)
      out.hit(t + 0.19, 'kick', 0.36)
      out.note(t + 0.19, 'bass', 41, 0.34)
      break
    case 'step':
      out.hit(t, 'step', 0.105 * roll(), roll())
      break
    case 'dash':
      out.hit(t, 'kick', 0.27, 1.43)
      out.glide(t, 123, 68, 0.27, 0.18)
      out.whoosh(t, 1780, 190, 0.33, 0.55, -0.3)
      out.whoosh(t + 0.04, 2100, 370, 0.4, 0.38, 0.3)
      break
    case 'gold':
      out.hit(t, 'stick', 0.16, 1.55)
      riff(t, [72, 76, 79, 84], 0.047, 0.14)
      riff(t + 0.17, [79, 84, 88], 0.066, 0.11, 'keys')
      break
    case 'snag':
      out.glide(t, 840, 365, 0.145, 0.103)
      out.hit(t + 0.115, 'stick', 0.105, 0.76)
      break
    case 'ready':
      riff(t, [72, 77], 0.06, 0.12)
      break
    case 'scrub':
      // Alternating hand strokes under the tap, with smaller scattered droplets.
      out.hit(t, 'stick', 0.139, 1.31)
      out.hit(t + 0.024, 'noise', 0.052, 0.42, 0, 1.085)
      out.whoosh(t, 540, 1030, 0.94, 0.238)
      out.whoosh(t + 0.37, 910, 435, 0.82, 0.218)
      for (let i = 0; i < 7; i++) {
        const at = t + i * 0.163
        const side = i % 2 ? 0.26 : -0.26
        const pitch = 282 + Math.random() * 402
        out.whoosh(at, 1570 * roll(), 2950 * roll(), i === 6 ? 0.22 : 0.41, 0.146, side)
        out.glide(at + Math.random() * 0.093, pitch, pitch * 1.79, 0.105, 0.072, 'sine', -side)
        if (i % 3 === 1) out.glide(at + 0.117, 513 * roll(), 1027, 0.063, 0.055, 'sine', side)
      }
      out.hit(t + 1.14, 'stick', 0.081, 1.13)
      break
    case 'clean':
      out.whoosh(t, 1030, 3620, 0.34, 0.159)
      riff(t, [72, 77, 81, 84], 0.049, 0.166)
      riff(t + 0.258, [79, 86], 0.066, 0.164)
      riff(t + 0.315, [53, 60, 65, 69], 0.006, 0.092, 'keys')
      out.whoosh(t + 0.236, 3790, 1950, 0.517, 0.062, 0.25)
      break
    case 'spoils':
      // Slightly detuned pairs beat against each other like fluttering wings.
      for (const detune of [-1, 1]) {
        const wave = detune < 0 ? 'sawtooth' : 'triangle'
        out.glide(t, 202 + detune * 7, 279 + detune * 11, 0.33, 0.074, wave, -0.27)
        out.glide(t + 0.128, 264 + detune * 11, 182 + detune * 6, 0.387, 0.066, wave, 0.29)
      }
      break
    case 'serve':
      out.hit(t, 'stick', 0.122, 1.23)
      out.glide(t, 784, 779, 0.4, 0.102)
      out.glide(t, 1757, 1754, 0.162, 0.043)
      out.whoosh(t + 0.012, 550, 1900, 0.242, 0.173)
      riff(t + 0.127, [81, 84], 0.088, 0.137)
      break
    case 'stack': {
      const tap = Math.max(0, Math.min(3, Math.floor(streak) - 1))
      const pitch = [65, 69, 72, 77][tap]!
      out.hit(t, 'stick', 0.13, 0.76 + 0.13 * tap)
      out.glide(t, 185 + 25 * tap, 90, 0.126, 0.143)
      out.note(t + 0.008, 'mallet', pitch, 0.187 + tap * 0.013, 0.155)
      out.note(t + 0.013, 'keys', pitch - 12, 0.106, 0.122)
      break
    }
    case 'toss': {
      const pitch = [.96, 1.14, 1.03, 1.22][(streak - 1) % 4]! * roll()
      out.whoosh(t, 270, 1830, .245, .26)
      out.hit(t + .057, 'nom', .171, pitch)
      out.glide(t + .038, 275, 621, .19, .08)
      break
    }
    case 'bite':
    case 'perfect': {
      // The simulation fires this at jaw closure, even if the toss was paused.
      const perfect = cue === 'perfect'
      const index = Math.max(0, Math.min(19, Math.floor(streak) - 1))
      const note = reward[index < 9 ? index : 5 + (index - 9) % 4]!
      const third = note % 12 === 5 || note % 12 === 0 ? 4 : 3
      out.hit(t, 'crunch', .35, roll(), -.21)
      out.hit(t + .049, 'crunch', .18, .64 * roll(), .19)
      out.glide(t, 183, 62, .234, .25)
      if (perfect) out.hit(t, 'kick', .28, 1.12)
      // A rubbery two-part gulp lands as the belly rebounds.
      out.glide(t + .105, 386 * roll(), 148, .132, .15)
      out.glide(t + .164, 198, 624 * roll(), .121, .129)
      out.note(t + .026, 'mallet', note, perfect ? .25 : .22, 0, .15)
      out.note(t + .042, 'keys', note - 12, .134, 0, -.16)
      if (perfect) {
        riff(t + .104, [note - 5, note, note + third], .056, .128)
        out.note(t + .175, 'keys', note - 17, .155)
        out.whoosh(t + .044, 1950, 4200, .4, .087, .25)
        out.note(t + .339, 'mallet', note + 12, .086, .113, -.4)
      }
      break
    }
    case 'miss':
      out.hit(t, 'stick', 0.25, 0.62)
      out.glide(t, 274, 94, 0.26, 0.23, 'triangle')
      out.glide(t + 0.095, 158, 73, 0.22, 0.17)
      break
    case 'stale':
      out.hit(t, 'bleh', 0.48, 0.69)
      out.glide(t, 203, 65, 0.62, 0.14, 'triangle')
      out.whoosh(t + 0.13, 1250, 240, 0.52, 0.33)
      for (let i = 0; i < 9; i++) {
        const pitch = 237 * roll() + (9 - i) * 21
        out.glide(t + 0.15 + i * 0.052, pitch, pitch * 1.86, 0.12, 0.122, 'sine', Math.random() - 0.5)
      }
      out.hit(t + 0.45, 'crunch', 0.13, 0.46)
      break
    case 'empty':
      riff(t + 0.102, [69, 72, 77, 81], 0.056, 0.143)
      out.note(t + 0.27, 'keys', 65, 0.16)
      break
    case 'alert':
      out.hit(t, 'snare', 0.19, 1.2)
      riff(t, [70, 76], 0.118, 0.19, 'reed')
      out.note(t + 0.118, 'reed', 64, 0.17)
      out.hit(t + 0.23, 'hey', 0.367, 0.89 * roll())
      break
    case 'windup':
      out.hit(t, 'stick', 0.23, 0.71)
      out.glide(t, 246, 331, 0.17, 0.21, 'triangle')
      out.hit(t + 0.138, 'stick', 0.21, 0.88)
      out.glide(t + 0.138, 331, 558, 0.34, 0.196, 'triangle')
      out.whoosh(t + 0.064, 280, 1710, 0.54, 0.36)
      break
    case 'catch':
      out.hit(t, 'snare', 0.38, 0.74)
      out.hit(t, 'kick', 0.42, 0.93)
      out.glide(t, 317, 82, 0.54, 0.253, 'triangle')
      riff(t + 0.1, [65, 59, 56], 0.104, 0.156, 'reed')
      break
    case 'escape':
      riff(t, [67, 69, 72], 0.067, 0.17)
      out.glide(t, 230, 577, 0.32, 0.11)
      break
    case 'low':
      out.hit(t, 'kick', 0.24, 1.64)
      out.hit(t + 0.16, 'kick', 0.225, 1.56)
      riff(t, [65, 60], 0.16, 0.105, 'keys')
      break
    case 'burst':
      out.hit(t + 0.33, 'inflate', 0.206)
      out.whoosh(t + 0.47, 198, 1430, 0.56, 0.274)
      for (let i = 0; i < 10; i++) {
        out.hit(t + 0.42 + i * Math.PI / 48, 'snare', 0.05 + i * 0.014, 0.8 + i * 0.052, i % 2 ? 0.25 : -0.25)
      }
      break
    case 'starved':
      out.hit(t + 0.47, 'deflate', 0.202)
      out.whoosh(t + 0.51, 1670, 210, 0.87, 0.31)
      out.hit(t + 1.37, 'step', 0.245, 0.71)
      out.glide(t + 1.38, 291, 106, 0.13, 0.18)
      break
    case 'pop':
      // Party cannon, a low boom, then little ricochets across the stereo field.
      out.hit(t, 'kick', 0.48, 0.8)
      out.hit(t, 'snare', 0.42, 0.65)
      out.glide(t, 153, 34, 0.91, 0.355)
      out.glide(t + 0.02, 425, 75, 0.34, 0.21, 'triangle')
      out.whoosh(t, 2150, 160, 0.72, 0.61)
      for (let i = 0; i < 12; i++) {
        const pitch = 130 + Math.random() * 440
        const pan = Math.random() * 1.8 - 0.9
        const at = t + 0.11 + i ** 1.35 * 0.026
        out.glide(at, pitch, pitch * 2.5, 0.16, 0.15 - 0.008 * i, 'sine', pan)
        out.hit(at, 'stick', 0.1, roll(), pan)
      }
      riff(t + 0.22, [77, 81, 84], 0.096, 0.138)
      break
    case 'win':
      riff(t, [65, 69, 72, 77], 0.096, 0.19, 'reed')
      riff(t + 0.52, [79, 81, 84], 0.127, 0.21)
      for (const [i, root] of [46, 48, 41].entries()) {
        const at = t + [0, 0.39, 0.765][i]!
        out.hit(at, 'kick', 0.28)
        out.note(at, 'bass', root, 0.33)
        riff(at, [root + 12, root + 16, root + 19], 0.011, 0.103, 'keys')
      }
      out.whoosh(t + 0.52, 1700, 2900, 0.93, 0.16)
      out.hit(t + 0.765, 'ride', 0.134, 0.77)
      out.note(t + 0.77, 'reed', 65, 0.18)
      break
    case 'lose':
      riff(t, [65, 64, 62, 60], 0.225, 0.184, 'reed')
      out.note(t, 'bass', 43, 0.3)
      out.note(t + 0.45, 'bass', 48, 0.3)
      out.glide(t + 0.82, 149, 68, 0.72, 0.2, 'triangle')
      riff(t + 0.9, [53, 56, 60], 0.021, 0.126, 'keys')
      break
    case 'pause':
    case 'resume':
      riff(t, cue === 'pause' ? [72, 65] : [65, 72], 0.076, 0.13, 'keys')
      break
    case 'refill':
      out.hit(t, 'stick', 0.087, 1.37)
      riff(t, [72, 74], 0.047, 0.082)
      break
  }
}
