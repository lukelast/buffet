import { ease, pulse } from './model'

// The jaw snaps shut at the scoring frame. Hold that pose briefly before the
// weight travels down to the belly. These curves never slow the simulation.
export function bitePose(t: number, oomph: number) {
  const draw = pulse(t, 0, .17, .36)
  const open = ease(t / .27) * ease((.47 - t) / .1)
  const chomp = ease((t - .39) / .075) * ease((.64 - t) / .11)
  const chew = pulse(t, .54, .64, .76)
  const gulp = pulse(t, .57, .74, .94)
  const scoop = ease(t / .385) * ease((.76 - t) / .24)
  const delight = ease((t - .395) / .07) * ease((.86 - t) / .16)
  const fling = pulse(t, .56, .76, 1) * Math.min(1, oomph)
  const wobble = pulse(t, .72, .86, .97) - .38 * pulse(t, .87, .946, 1)
  return { draw, open, chomp, chew, gulp, scoop, delight, fling, wobble }
}
