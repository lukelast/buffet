import {
  BufferGeometry, Color, Euler, Float32BufferAttribute, Group, Matrix4,
  Mesh, MeshPhongMaterial, Vector3,
} from 'three'

export const tau = Math.PI * 2
export type Row = [radius: number, y: number, color: number]
type Shape = (point: Vector3, angle: number, row: number, column: number, tint: Color) => void
const glaze = new MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x292325 })

/** Bake the ingredients into a single indexed mesh. Profiles run bottom to top. */
export class DishMesh {
  private readonly positions: number[] = []
  private readonly colors: number[] = []
  private readonly indices: number[] = []
  private transform = new Matrix4()
  readonly low: boolean

  constructor(low: boolean) {
    this.low = low
  }

  place(x: number, y: number, z: number, pitch: number, yaw: number, roll: number, add: () => void) {
    const parent = this.transform
    const local = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
    this.transform = parent.clone().multiply(local.setPosition(x, y, z))
    add()
    this.transform = parent
  }

  // Connect neighboring rings, merging zero-radius rings into single poles.
  // Optional deformation and tinting happen in the ingredient's local space.
  loft(rows: Row[], sides: number, shape?: Shape) {
    const p = new Vector3()
    const baseTint = new Color()
    const tint = new Color()
    let prev = 0
    let prevCount = 0
    rows.forEach(([r, y, color], j) => {
      const base = this.positions.length / 3
      const count = r === 0 ? 1 : sides
      baseTint.setHex(color)
      for (let i = 0; i < count; i++) {
        const angle = i * tau / sides
        p.set(r * Math.sin(angle), y, r * Math.cos(angle))
        tint.copy(baseTint)
        shape?.(p, angle, j, i, tint)
        p.applyMatrix4(this.transform)
        this.positions.push(p.x, p.y, p.z)
        this.colors.push(tint.r, tint.g, tint.b)
      }
      if (j) {
        for (let i = 0; i < sides; i++) {
          const a = prev + i % prevCount
          const b = prev + (i + 1) % prevCount
          const c = base + i % count
          const d = base + (i + 1) % count
          if (a !== b) this.indices.push(a, b, c)
          if (c !== d) this.indices.push(c, b, d)
        }
      }
      prev = base
      prevCount = count
    })
  }

  oval(color: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sides = 10) {
    const steps = Math.ceil(sides / 2)
    const rows: Row[] = [[0, -ry, color]]
    for (let i = 1; i < steps; i++) {
      const a = i * Math.PI / steps
      rows.push([Math.sin(a), -ry * Math.cos(a), color])
    }
    rows.push([0, ry, color])
    this.loft(rows, sides, p => {
      p.x = x + p.x * rx
      p.y += y
      p.z = z + p.z * rz
    })
  }

  finish() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    const center = geo.boundingBox!.getCenter(new Vector3())
    const size = geo.boundingBox!.getSize(new Vector3())
    const scale = 1 / Math.max(size.x, size.z)
    geo.translate(-center.x, -geo.boundingBox!.min.y, -center.z)
    geo.scale(scale, scale, scale)
    const mesh = new Mesh(geo, glaze)
    mesh.castShadow = true
    mesh.receiveShadow = true
    const dish = new Group()
    dish.add(mesh)
    return dish
  }
}

/** Map a unit circle to a rounded square. */
export function squircle(a: number, power: number) {
  return (Math.abs(Math.sin(a)) ** power + Math.abs(Math.cos(a)) ** power) ** (-1 / power)
}

