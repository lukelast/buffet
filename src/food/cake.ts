import { type DishMesh, tau } from './mesh'
import { slice } from './slice'
import { leaf } from './garnish'

function strawberry(b: DishMesh) {
  b.loft([
    [0, -.019, 0xad0014], [.081, .014, 0xdf071e], [.126, .083, 0xfd172f],
    [.157, .171, 0xf81932], [.158, .219, 0xfa2338], [.136, .262, 0xff4556],
    [.077, .288, 0xdb0b20], [0, .279, 0xc10619],
  ], b.low ? 12 : 28)
  if (!b.low) {
    const seeds = (r: number, y: number, count: number, pitch: number) => {
      for (let i = 0; i < count; i++) {
        const a = i * tau / count + r * 33
        b.place(Math.sin(a) * r, y, Math.cos(a) * r, pitch, a, .13,
          () => b.oval(0xffe776, 0, 0, 0, .009, .014, .007, 6))
      }
    }
    seeds(.108, .052, 7, .56)
    seeds(.142, .132, 10, .28)
    seeds(.156, .211, 11, -.17)
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * tau / 6
    b.place(.063 * Math.sin(angle), .307, .063 * Math.cos(angle), .33, angle, 0,
      () => leaf(b, .166, .05, i % 2 === 0))
  }
}

function rosette(b: DishMesh, x: number, z: number, r: number) {
  b.loft([
    [0, 0, 0xf4bba6], [.73, -.04, 0xffdfc4], [.92, .35, 0xfff8e9],
    [.8, .68, 0xfffaf4], [.54, .95, 0xfffbfa], [.29, 1.15, 0xfff2ec],
    [.12, 1.36, 0xfffaf8], [0, 1.54, 0xfffdf0],
  ], b.low ? 10 : 24, (p, a) => {
    const flutes = 1 + .16 * Math.sin(a * 6 - 7 * p.y)
    p.x = x + r * (p.x * flutes + .12 * p.y ** 2)
    p.z = z + r * p.z * flutes
    p.y = .518 + r * p.y
  })
}

export function cake(b: DishMesh) {
  b.place(0, 0, 0, 0, -.72, 0, () => {
    const layer = slice(b)
    for (const offset of [0, .299]) {
      b.place(0, offset, 0, 0, 0, 0, () => {
        layer([
          [0, 0, 0xc85d19], [.966, 0, 0xea8930], [1, .017, 0xffb24a],
          [1, .104, 0xffcf75], [.979, .119, 0xf59d37], [0, .122, 0xfda84a],
        ])
        layer([
          [0, .11, 0x9d0628], [.99, .111, 0xdf0d31],
          [1.008, .135, 0xff224a], [0, .144, 0xef1446],
        ])
        if (b.low) return
        for (const side of [-1, 1]) {
          for (let i = 0; i < 13; i++) {
            const t = .15 + .73 * ((i * .618 + offset) % 1)
            const y = .06 + .024 * Math.sin(i * 13.76 + offset * 5)
            const r = .006 + .006 * (i % 3) / 2
            b.oval(0xf49a36, side * .44 * t, y, .665 - .975 * t, r, r * .8, r, 5)
          }
        }
      })
    }
    // A cross section of berry halves suspended in vanilla cream.
    layer([
      [0, .13, 0xf19c88], [.989, .129, 0xffd4ca], [1, .156, 0xfff2e0],
      [1, .282, 0xfff8ef], [.98, .306, 0xffd9bc], [0, .305, 0xf5aa98],
    ])
    for (const side of [-1, 1]) {
      for (const t of [.238, .494, .75]) {
        b.place(side * .44 * t, .214, .665 - .975 * t, 0, Math.atan2(side * .975, .44), 0, () => {
          b.loft([
            [0, -.011, 0xc5062c], [1, -.006, 0xe90f34], [1, .003, 0xff0a30],
            [.72, .007, 0xff3853], [.38, .009, 0xff9190], [0, .009, 0xffcbc4],
          ], b.low ? 10 : 16, p => p.set(.084 * p.x * (1 - .3 * p.z), -.082 * p.z, p.y))
        })
      }
    }
    layer([
      [0, .428, 0xffb7b3], [.997, .432, 0xffd9c8], [1.019, .463, 0xfff8ef],
      [1.013, .497, 0xfffbf2], [.962, .522, 0xfffbf8], [0, .526, 0xffdfdd],
    ])
    for (const x of [-.198, 0, .198]) rosette(b, x, -.252 + .24 * x * x, .114)
    rosette(b, 0, .386, .079)
    b.place(0, .519, .101, .151, .52, .16, () => strawberry(b))
  })
}
