import type { DishMesh, Row } from './mesh'
import type { Vector3 } from 'three'

type Point = [x: number, z: number]

// All the layers of a slice share a tapered outline with a curved back edge.
export function slice(b: DishMesh, fine = false) {
  const side = fine ? (b.low ? 19 : 46) : (b.low ? 4 : 10)
  const corner = b.low ? 4 : 8
  const edge: Point[] = []
  function curve(n: number, [a, b]: Point, [c, d]: Point, [e, f]: Point) {
    for (let i = 0; i < n; i++) {
      const t = i / n
      const s = 1 - t
      edge.push([s * s * a + 2 * t * s * c + t * t * e, s * s * b + 2 * t * s * d + t * t * f])
    }
  }
  const near: Point = [.0352, .587]
  const far: Point = [.418, -.26125]
  const end: Point = [.396, -.328]
  const back = ([x, z]: Point): Point => [-x, z]
  curve(corner, back(near), [0, .665], near)
  curve(side, near, [.2266, .162875], far)
  curve(corner, far, [.44, -.31], end)
  curve(corner * 2, end, [0, -.481], back(end))
  curve(corner, back(end), [-.44, -.31], back(far))
  curve(side, back(far), [-.2266, .162875], back(near))

  return (rows: Row[], shape?: (p: Vector3, x: number, z: number, row: number) => void) => {
    b.loft(rows, edge.length, (p, _, j, i) => {
      const [x, z] = edge[i]!
      const r = rows[j]![0]
      p.x = x * r
      p.z = z * r
      if (r > 0) shape?.(p, x, z, j)
    })
  }
}
