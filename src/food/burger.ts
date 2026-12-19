import { type DishMesh, squircle } from './mesh'

export function burger(b: DishMesh) {
  const n = b.low ? 20 : 44
  // Brioche heel.
  b.loft([
    [0, 0, 0xa24011], [.35, 0, 0xa24011], [.406, .013, 0xc4530d],
    [.44, .046, 0xef8524], [.443, .087, 0xffbc55], [.43, .122, 0xffcb6a],
    [.394, .135, 0xc26a1c], [0, .135, 0xac4917],
  ], n)
  // Grilled patty.
  b.loft([
    [0, .12, 0x44100c], [.411, .119, 0x47110a], [.453, .144, 0x612612],
    [.464, .185, 0x893c1e], [.46, .238, 0x702a12], [.418, .282, 0x48140c],
    [0, .282, 0x48140c],
  ], n, (p, a, row) => {
    if (row === 0 || row === 6) return
    const swell = 1 + .018 * Math.sin(a * 8 + row) + .01 * Math.cos(a * 13)
    p.x *= swell
    p.z *= swell
    p.y += .006 * Math.sin(a * 9 - row)
  })
  // Melted corners hang over the patty.
  b.place(0, 0, 0, 0, -.93, 0, () => {
    b.loft([
      [0, .266, 0xeca108], [.414, .265, 0xef8e00], [.426, .278, 0xffad0a],
      [.425, .305, 0xffcf13], [.407, .321, 0xffdb24],
      [.382, .322, 0xffca0a], [.348, .322, 0xffca0a], [0, .322, 0xe57900],
    ], b.low ? 28 : 60, (p, a) => {
      const r = Math.hypot(p.x, p.z) * squircle(a, 8)
      const drip = Math.max(0, r - .43)
      const size = r - drip + .081 * (1 - Math.exp(-drip / .081))
      p.x = Math.sin(a) * size
      p.z = Math.cos(a) * size
      p.y -= drip ** 2 / (.06 + drip) * (1.53 + .12 * Math.cos(3 * a))
    })
  })
  // Tomato, lettuce with curled frills.
  b.loft([
    [0, .29, 0x93140b], [.406, .29, 0xb50c0b], [.433, .313, 0xef1810],
    [.435, .36, 0xff3820], [.413, .39, 0xc71307], [0, .39, 0x861107],
  ], n, p => {
    p.x += .016
    p.y += .013
  })
  b.loft([
    [0, .37, 0x357908], [.42, .363, 0x57a907], [.49, .383, 0x7cc715],
    [.505, .406, 0xb1ec2a], [.479, .435, 0xa5e72b], [.396, .443, 0x59940a],
    [0, .447, 0x246207],
  ], b.low ? 36 : 108, (p, a) => {
    const edge = (p.lengthSq() - p.y * p.y) * 4
    const swell = 1 + edge * (.031 * Math.sin(a * 6) + .018 * Math.cos(a * 12))
    p.y += edge * (.036 * Math.cos(a * 8) + .018 * Math.sin(a * 13))
    p.x *= swell
    p.z *= swell
  })
  // Golden crown with sesame seeds following the elliptical dome.
  b.loft([
    [0, .426, 0xb34d0b], [.41, .424, 0xd57426], [.448, .447, 0xffbf55],
    [.459, .487, 0xffd579], [.451, .542, 0xffb84c], [.419, .6, 0xff9427],
    [.357, .654, 0xf5821a], [.276, .697, 0xef7414], [.164, .727, 0xec7013],
    [0, .742, 0xef7311],
  ], n)
  const count = b.low ? 13 : 28
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996
    const u = Math.sqrt((i + .4) / count) * .92
    const r = .458 * u
    const h = Math.sqrt(1 - u * u)
    b.place(Math.sin(a) * r, .488 + .254 * h, Math.cos(a) * r,
      Math.atan2(.254 * u, .458 * h), a, 0, () => {
        b.place(0, 0, 0, 0, i * 1.3, 0, () => {
          b.oval(0xffedbc, 0, 0, 0, .014, .011, .031, b.low ? 5 : 8)
        })
      })
  }
}
