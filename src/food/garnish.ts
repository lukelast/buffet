import { type DishMesh, squircle } from './mesh'

/** Small pointed leaf, its tip towards local +Z. */
export function leaf(b: DishMesh, length: number, width: number, light = false) {
  b.loft([
    [0, -.09, 0x34721e], [.7, -.08, 0x488514],
    [1, 0, light ? 0x92d528 : 0x69bc21], [.64, .11, light ? 0xc8ed59 : 0x96dd4a],
    [0, .16, light ? 0x93cc2d : 0x83c71c],
  ], b.low ? 8 : 16, (p, a) => {
    const shape = 1 - .56 * Math.abs(p.z)
    p.x *= width * shape
    p.y = width * p.y + length * (.2 * p.z ** 2 - .05 * Math.abs(Math.sin(a)))
    p.z *= length * .5
  })
}

export function cube(b: DishMesh, w: number, h: number, d: number, color: number, edge: number) {
  b.loft([
    [0, 0, edge], [.87, 0, edge], [1, h * .14, edge],
    [1, h * .8, color], [.96, h * .96, color], [.86, h, color],
    [0, h, color],
  ], b.low ? 12 : 24, (p, a) => {
    const scale = squircle(a, 6)
    p.x *= w * .5 * scale
    p.z *= d * .5 * scale
  })
}
