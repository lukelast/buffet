import { type DishMesh, squircle, tau, type Row } from './mesh'
import { cube } from './garnish'

function nigiri(b: DishMesh) {
  // Cushioned rice bed and individual grains at the edges.
  b.loft([
    [0, 0, 0xe2cac4], [.74, 0, 0xe4d7d7], [.93, .027, 0xfff4e5],
    [1, .086, 0xfffef8], [.965, .149, 0xfff6f0], [.82, .213, 0xe9b7a0],
    [0, .231, 0xd49e85],
  ], b.low ? 16 : 32, (p, a) => {
    const shape = squircle(a, 3.7)
    p.x *= .32 * shape
    p.z *= .18 * shape
  })
  const count = b.low ? 14 : 36
  for (let i = 0; i < count; i++) {
    const a = i * 2.4
    const height = .085 + .042 * Math.sin(i * 21.64)
    const r = .972 * squircle(a, 3.7)
    b.place(.32 * Math.sin(a) * r, height, .18 * Math.cos(a) * r, 0, a, .78 * Math.sin(i),
      () => b.oval(0xfffdf7, 0, 0, 0, .042, .023, .02, b.low ? 5 : 7))
  }
  // Alternating salmon and cream bands bend with the fillet in one surface.
  const fish: Row[] = [
    [0, -.406, 0xf04c18], [.65, -.397, 0xff6129], [.94, -.367, 0xff7243],
    [1, -.327, 0xff6a31],
  ]
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .137
    fish.push([1, x - .021, 0xff5429], [1, x - .012, 0xffdbb2],
      [1, x + .012, 0xffe1b4], [1, x + .02, 0xff622d])
  }
  fish.push([1, .337, 0xff6b27], [.94, .377, 0xff6524],
    [.65, .407, 0xff581e], [0, .418, 0xe83c19])
  b.loft(fish, b.low ? 12 : 24, (p, a, _, _i, tint) => {
    const shape = squircle(a, 3.4)
    const z = p.z * shape
    const stripe = (.041 - .09 * Math.abs(z)) * Math.min(1, (1 - Math.abs(p.y) / .418) * 3)
    const x = p.y + stripe
    const y = .244 - .069 * p.x * shape - .112 * (x / .408) ** 4 - .021 * z ** 2
    tint.multiplyScalar(1 - .32 * Math.max(0, p.x))
    p.set(x, y, .21 * z)
  })
}

function maki(b: DishMesh) {
  b.loft([
    [0, 0, 0x100f1e], [.213, 0, 0x151522], [.24, .014, 0x182129],
    [.247, .046, 0x212c31], [.245, .412, 0x263743], [.238, .442, 0x3e5152],
    [.22, .448, 0x162025], [.193, .42, 0x293531], [0, .408, 0x303832],
  ], b.low ? 16 : 36, (p, a, _, _i, tint) => {
    const ripple = Math.sin(a * 13)
    p.y += p.y * ripple * .01
    tint.multiplyScalar(1 + .128 * ripple)
  })
  b.loft([
    [0, .409, 0xffded3], [.212, .419, 0xfbe3d8], [.221, .442, 0xfff3df],
    [.192, .461, 0xfffcf8], [0, .466, 0xffefeb],
  ], b.low ? 16 : 32)
  b.place(-.066, .454, .006, 0, -.08, 0, () => cube(b, .145, .034, .199, 0xff3151, 0xb50029))
  b.place(.071, .453, -.067, 0, .033, 0, () => cube(b, .112, .035, .105, 0xffd331, 0xff8716))
  b.place(.068, .455, .055, 0, -.02, 0, () => cube(b, .11, .038, .123, 0x8edd29, 0x1b8409))
  if (!b.low) {
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12
      b.place(.19 * Math.sin(a), .454, .19 * Math.cos(a), 0, a + i, 0,
        () => b.oval(0xfffaf6, 0, 0, 0, .032, .015, .016, 7))
    }
  }
}

export function sushi(b: DishMesh) {
  b.place(-.088, 0, .127, 0, -.35, 0, () => nigiri(b))
  b.place(.208, 0, -.266, 0, -.42, 0, () => maki(b))
}
