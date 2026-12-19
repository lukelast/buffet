import type { DishMesh } from './mesh'
import { leaf } from './garnish'
import { slice } from './slice'

export function pizza(b: DishMesh) {
  b.place(0, 0, 0, 0, -.72, 0, () => {
    const layer = slice(b)
    layer([
      [0, 0, 0xa13709], [.94, 0, 0xba4909], [1, .015, 0xe07117],
      [1, .066, 0xffbe65], [.973, .088, 0xffad41], [0, .09, 0xffb942],
    ])
    layer([
      [0, .08, 0x981407], [.986, .079, 0xbd1d06], [1, .103, 0xe72d0c],
      [.978, .137, 0xd32a05], [0, .14, 0xbb1e03],
    ])
    // Molten cheese slumps down the cut edges.
    const cheeseWeights = [0, .96, 1, .64, .03, 0]
    slice(b, true)([
      [0, .123, 0xe67810], [.99, .12, 0xe77b06], [1.05, .127, 0xffae08],
      [1.069, .15, 0xffd11a], [1, .177, 0xffdc2f],
      [.92, .183, 0xffe252], [0, .186, 0xffcb1a],
    ], (p, x, z, row) => {
      p.x *= 1 - .102 * Math.min(1, Math.max(0, -.21 - z) * 14)
      const drop = (center: number, width: number) => 1 / (1 + ((z - center) / width) ** 4)
      const pull = x > 0
        ? .097 * drop(.295, .055) + .048 * drop(.122, .044) + .075 * drop(-.096, .065)
        : .041 * drop(.357, .061) + .096 * drop(.051, .068) + .055 * drop(-.173, .059)
      p.y -= (pull + .087 * drop(.629, .05)) * cheeseWeights[row]!
    })
    // Plump bread rim. Its long axis is bent to match the curved back.
    b.loft([
      [0, -.454, 0xc94b0a], [.72, -.438, 0xf78826], [.92, -.403, 0xffa53b],
      [1, -.34, 0xfc8317], [1, -.257, 0xff9122], [.972, -.176, 0xed7614],
      [1.04, -.089, 0xfb851b], [1.02, .005, 0xff9628], [.965, .088, 0xed7919],
      [1.04, .166, 0xf88519], [1, .25, 0xff942c], [1, .34, 0xfc8017],
      [.92, .403, 0xff922a], [.72, .438, 0xf78826], [0, .454, 0xc94b0a],
    ], b.low ? 10 : 22, (p, _, _row, _i, color) => {
      const x = p.y
      p.y = .147 - .133 * p.x
      p.x = x
      p.z = -.346 + .425 * x * x + .113 * p.z
      color.g *= 1 - .4 * Math.max(0, (p.y - .16) * 8)
    })
    const pepperoni = (x: number, z: number, r: number) => {
      b.place(x, .182, z, 0, (x - z) * 6, 0, () => {
        b.loft([
          [0, -.009, 0x961009], [r * .9, -.006, 0xb20c05], [r, .013, 0xb91907],
          [r * .978, .027, 0xdc2008], [r * .875, .031, 0xff4623],
          [r * .71, .026, 0xdb1608], [0, .022, 0xf6220e],
        ], b.low ? 10 : 22, (p, a) => {
          p.y += Math.hypot(p.x, p.z) * .05 * Math.cos(a * 3)
        })
        if (b.low) return
        b.oval(0xff8240, -.03, .024, .043, .016, .004, .01, 8)
        b.oval(0xff7326, .036, .024, .024, .009, .004, .01, 8)
      })
    }
    pepperoni(0, .345, .103)
    pepperoni(.104, .107, .102)
    pepperoni(-.109, .113, .103)
    pepperoni(.211, -.103, .105)
    pepperoni(-.019, -.104, .096)
    pepperoni(-.229, -.085, .092)
    b.place(.16, .196, .215, .085, -.77, .5, () => leaf(b, .136, .049))
    b.place(.151, .192, .266, -.033, .253, .21, () => leaf(b, .108, .041, true))
    b.place(-.123, .207, -.176, .31, .47, .58, () => leaf(b, .118, .042))
  })
}
