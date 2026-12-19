import { type DishMesh, tau, type Row } from './mesh'

export function chicken(b: DishMesh) {
  b.place(0, 0, 0, 0, .23, -1.02, () => {
    // Knuckle and exposed bone.
    b.loft([
      [0, .355, 0xa96022], [.085, .4, 0xc67d33], [.078, .504, 0xffdc92],
      [.065, .618, 0xffefd1], [.082, .699, 0xffedd3], [0, .759, 0xfff4e8],
    ], b.low ? 10 : 20)
    b.place(0, .738, 0, 0, -.42, 0, () => {
      for (const x of [-.066, .066]) {
        b.oval(0xfff4db, x, 0, 0, .106, .11, .093, b.low ? 10 : 20)
      }
    })
    const crust: Row[] = [
      [0, -.336, 0x962b04], [.117, -.318, 0xba4203], [.19, -.287, 0xd95b05],
      [.248, -.241, 0xe25c06], [.286, -.18, 0xf4720d], [.312, -.12, 0xf88c16],
      [.318, -.054, 0xf7911c], [.319, 0, 0xff8e19], [.309, .061, 0xff8d16],
      [.278, .112, 0xee7610], [.25, .173, 0xea6d09], [.207, .221, 0xe86a08],
      [.188, .27, 0xea700b], [.172, .334, 0xe9760c], [.162, .389, 0xe9700a],
      [.144, .43, 0xe16407], [.118, .46, 0xcf5407], [.076, .477, 0xac3a12],
      [0, .474, 0x752707],
    ]
    b.loft(crust, b.low ? 16 : 42, (p, a, row, i, tint) => {
      const grain = Math.sin(Math.sin(i * 78.233 + row * 12.9898) * 43758.5)
      const ridges = 1 + .038 * Math.sin(6 * a + p.y * 14) + .026 * Math.sin(a * 3) + .041 * grain
      p.x *= ridges
      p.z *= ridges
      tint.g *= .87 + .227 * grain
    })
    // A scattering of raised, toasted crumbs follows the drumstick's taper.
    const crumbs = [0xffa22d, 0xf2780f, 0xe96205, 0xff9818]
    const count = b.low ? 26 : 65
    for (let i = 0; i < count; i++) {
      const t = 1 + ((i * .7548776 + .03) % 1) * 14
      const a = i * tau * .5698403
      const j = Math.floor(t)
      const f = t - j
      const [r0, y0] = crust[j]!
      const [r1, y1] = crust[j + 1]!
      const r = r0 * (1 - f) + r1 * f
      const y = y0 * (1 - f) + y1 * f
      const size = .024 + .031 * (.5 + .5 * Math.sin(i * 41.81))
      b.place(Math.sin(a) * r, y, Math.cos(a) * r, 0, a, i * 3.7, () => {
        const color = crumbs[i % crumbs.length]!
        b.oval(color, 0, 0, -.007, size, size * .76, size * .58, b.low ? 6 : 8)
        if (i % 2 === 0 && !b.low) {
          b.oval(0xffbe4a, .022, size * .78, .001, .018, .021, .016, 7)
        }
      })
    }
  })
}
