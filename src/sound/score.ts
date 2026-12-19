import type { Channel } from './channel'

type Groove = 'menu' | 'play' | 'chase'

// “Five More Minutes” — a two-chorus swing tune. Each row is a bar:
// walking bass, rootless piano voicing, and swung eighths (0 = rest).
type Bar = [bass: number[], keys: number[], lead: number[]]
const bars: Bar[] = [
  [[41, 45, 48, 49], [57, 62, 67], [ 0, 72, 74,  0, 77,  0, 74, 72]], // F6/9
  [[50, 45, 42, 44], [54, 60, 64], [69,  0,  0, 66,  0,  0,  0,  0]], // D9
  [[43, 46, 50, 49], [58, 65, 69], [ 0, 70, 72,  0, 74,  0, 72, 70]], // Gm9
  [[48, 43, 46, 44], [58, 64, 69], [67,  0,  0,  0, 64, 67,  0,  0]], // C13
  [[45, 48, 52, 51], [55, 60, 64], [ 0, 72, 74,  0, 76,  0, 79,  0]], // Am7
  [[50, 48, 45, 42], [54, 60, 64], [78,  0,  0, 74,  0, 72, 69,  0]],
  [[43, 50, 53, 49], [58, 62, 65], [70,  0,  0, 74,  0,  0,  0,  0]],
  [[48, 46, 43, 40], [58, 64, 69], [ 0,  0,  0,  0, 67, 69, 70, 71]],
  [[41, 45, 48, 52], [57, 62, 67], [72,  0, 74,  0, 77,  0, 74, 72]],
  [[51, 48, 41, 45], [57, 63, 67], [69,  0,  0, 72, 75,  0,  0,  0]], // F9/Eb
  [[46, 50, 53, 45], [57, 62, 65], [74,  0,  0, 70,  0,  0, 69,  0]], // Bbmaj7
  [[46, 41, 43, 47], [55, 61, 65], [68,  0,  0, 67,  0,  0,  0,  0]], // Bbm6
  [[48, 45, 41, 39], [57, 62, 65], [ 0,  0, 69, 70, 72,  0, 77,  0]], // F/C
  [[38, 45, 48, 44], [54, 60, 64], [ 0, 76,  0, 74, 72,  0, 69,  0]],
  [[43, 46, 50, 49], [58, 65, 69], [70,  0, 74,  0,  0,  0, 67,  0]],
  [[48, 43, 46, 40], [58, 64, 69], [ 0, 69,  0, 67, 65,  0,  0,  0]],
]

const solo = [
  [ 0,  0,  0, 69,  0, 72, 74, 77], [76,  0,  0, 72,  0, 69,  0, 66],
  [67,  0,  0, 70,  0,  0,  0,  0], [ 0,  0, 69,  0, 70,  0,  0, 72],
  [76,  0,  0,  0, 79,  0, 76, 72], [ 0,  0, 74,  0,  0,  0,  0,  0],
  [ 0, 74,  0, 77,  0, 79,  0, 81], [ 0, 79,  0, 76,  0, 72,  0,  0],
]
// The chase keeps the same clock, but borrows a minor-key B section.
const pursuit: Bar[] = [
  [[41, 48, 44, 47], [56, 60, 63], [77,  0,  0, 72, 71, 72,  0, 75]], // Fm7
  [[48, 43, 40, 42], [55, 58, 64], [76,  0,  0, 72, 71, 72,  0,  0]], // C7
  [[43, 46, 49, 45], [58, 61, 65], [70,  0, 73, 72,  0, 70,  0, 67]], // Gm7b5
  [[48, 46, 43, 40], [58, 61, 64], [ 0, 67,  0, 72, 76,  0, 79, 76]], // C7b9
]
const comp = [[0, 3, 7], [2, 5], [0, 5], [1, 4, 7]]

/** Schedule one eighth on the audio clock. Changes of pace keep the current phrase. */
export function scoreBeat(out: Channel, mode: Groove, tick: number, at: number) {
  const chase = mode === 'chase'
  const menu = mode === 'menu'
  const beat = 60 / (chase ? 172 : menu ? 116 : 142)
  const swing = chase ? 0.566 : 0.608
  const eighth = tick % 8
  const bar = Math.floor(tick / 8) % 32
  const [bass, keys, melody] = chase ? pursuit[bar % 4]! : bars[bar % 16]!
  const response = !chase && bar >= 16 && bar < 24
  const notes = response ? solo[bar - 16]! : melody
  const stressed = eighth === 0 || eighth === 4

  if (eighth % 2 === 0 && (!menu || stressed)) {
    out.note(at, 'bass', bass[eighth / 2]!, stressed ? 0.267 : 0.21, beat * (menu ? 1.47 : 0.78))
  }

  // A deliberately loose comp: each chord is rolled up the keyboard.
  if (comp[bar % 4]!.includes(eighth)) {
    keys.forEach((pitch, i) => out.note(
      at + 0.006 * i, 'keys', pitch, stressed ? 0.084 : 0.073, beat * (stressed ? 0.88 : 0.39), -0.42,
    ))
  }

  const pitch = notes[eighth]!
  if (pitch) {
    const reed = chase || response
    const gate = notes[eighth + 1] ? beat * 0.28 : beat * 0.81
    out.note(at + 0.005, reed ? 'reed' : 'mallet', pitch - (chase ? 12 : 0), 0.14, gate, 0.31)
    if (chase && eighth % 2 === 0) out.note(at, 'mallet', pitch, 0.093, beat * 0.28, -0.2)
  }

  if (stressed) out.hit(at, 'kick', eighth ? 0.125 : 0.19)
  if (eighth === 2 || eighth === 6) {
    out.hit(at + 0.009, 'stick', 0.131, 1 + 0.04 * Math.random(), -0.29)
    if (!menu) out.hit(at + 0.004, 'snare', chase ? 0.181 : 0.121, 1, -0.16)
  }
  if (chase || eighth % 2 === 0 || (!menu && eighth % 4 === 3)) {
    out.hit(at, 'ride', stressed ? 0.058 : 0.043, 0.82 + Math.random() * 0.1, 0.4, beat * 0.4)
  }
  if (chase && eighth % 4 === 3) {
    out.hit(at, 'kick', 0.1, 1.13)
    out.note(at, 'keys', bass[(eighth - 1) / 2]! + 12, 0.09, 0.07, 0.12)
  }
  if (bar % 4 === 3 && eighth === 7 && !menu) {
    out.hit(at, 'snare', 0.08, 1.1, -0.18)
    out.hit(at + 0.16 * beat, 'snare', 0.07, 1.17, -0.12)
  }
  return beat * (eighth % 2 ? 1 - swing : swing)
}
