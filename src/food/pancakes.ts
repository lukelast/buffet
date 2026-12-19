import { type DishMesh, tau } from './mesh'
import { cube, leaf } from './garnish'

export function pancakes(b: DishMesh) {
  const n = b.low ? 20 : 44
  for (let i = 0; i < 4; i++) {
    b.loft([
      [0, 0, 0x983011], [.42, .002, 0xac4915], [.457, .019, 0xd96d26],
      [.473, .049, 0xfaa44c], [.471, .084, 0xffd67c], [.46, .112, 0xffc263],
      [.426, .135, 0xe77926], [.372, .141, 0xd95d13], [0, .142, 0xdf7328],
    ], n, (p, a) => {
      const edge = Math.hypot(p.x, p.z)
      const swell = 1 + .009 * Math.sin(a * 7 + i * 3)
      p.x = p.x * swell + .008 * Math.cos(i * 5)
      p.y += i * .127 + edge * .01 * Math.sin(a * 5 + i)
      p.z = p.z * swell + .009 * Math.sin(i * 3)
    })
  }
  // Sweep the syrup skirt over the lip, with rounded ends on the long drops.
  const drips: [angle: number, width: number, length: number][] = [
    [-2.72, .19, .30], [-1.97, .11, .09], [-1.19, .18, .177],
    [-.4, .134, .309], [.3, .122, .122], [.77, .15, .241], [1.56, .09, .126],
    [1.85, .14, .33], [2.54, .145, .17],
  ]
  const syrupWeights = [0, .95, 1, .98, .18]
  function drip(a: number) {
    let depth = 0
    for (const [angle, width, length] of drips) {
      const d = 2 * Math.sin((a - angle) / 2) / width
      depth += length / (1 + d ** 4)
    }
    return depth
  }
  b.loft([
    [0, .489, 0x7b2303], [.94, .487, 0x832c06], [.99, .491, 0x9c3602],
    [1, .512, 0xc85003], [.988, .533, 0xea760a], [.937, .544, 0xd05e05],
    [.84, .55, 0xae4105], [0, .552, 0xa13706],
  ], b.low ? 72 : 192, (p, a, i) => {
    const depth = drip(a)
    const reach = 1 - Math.exp(-depth * 36)
    const extent = .346 + .158 * reach + .007 * Math.sin(5 * a)
    p.x *= extent
    p.z *= extent
    if (i !== 0 && i < 5) {
      p.y += (1 - reach) * .036 - depth * syrupWeights[i]!
    }
  })
  if (!b.low) {
    for (const a of [-2.72, -1.19, -.4, .77, 1.85]) {
      const r = .504 + .007 * Math.sin(5 * a)
      b.place(Math.sin(a) * r, .46 - drip(a) * .65, Math.cos(a) * r, 0, a, 0, () => {
        b.oval(0xffcf57, -.015, .023, 0, .009, .031, .005, 8)
      })
    }
    b.place(-.206, .55, .211, 0, -.77, 0, () => {
      b.oval(0xffc954, 0, 0, 0, .057, .004, .01, 12)
      b.oval(0xffdc7e, .079, 0, 0, .012, .004, .009, 8)
    })
  }
  b.place(-.076, .549, .042, 0, .39, 0, () => {
    cube(b, .287, .118, .262, 0xffec6f, 0xffb424)
  })
  b.place(.166, .612, -.21, .26, -1.3, -.4, () => leaf(b, .26, .083))
  b.place(.303, .583, -.082, -.19, 1.14, .1, () => leaf(b, .231, .081, true))
  for (let i = 0; i < 3; i++) {
    const a = i * tau / 3
    b.place(.184 + Math.sin(a) * .08, .616 + i * .014, -.069 + Math.cos(a) * .093,
      .4 + .18 * i, a * .7, -.3, () => {
        b.loft([
          [0, -.086, 0x261933], [.065, -.055, 0x332350], [.087, -.01, 0x36316a],
          [.078, .041, 0x4d51a6], [.052, .073, 0x7778c1], [.031, .076, 0x6b6ab3],
          [.022, .075, 0x201533], [0, .07, 0x211435],
        ], b.low ? 8 : 16)
      })
  }
}
