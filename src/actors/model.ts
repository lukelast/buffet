import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'

export type Point = [number, number, number]
type Shape = (u: number, v: number) => Point
type Paint = number | ((u: number, v: number) => number)
type Warp = (x: number, y: number, z: number) => Point

const satin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.84 })
const enamel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32 })
const prototypes = new Map<string, BufferGeometry>()
export const TAU = 2 * Math.PI
export const sides = [-1, 1] as const
export const clamp = (t: number) => Math.max(0, Math.min(t, 1))
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const pulse = (t: number, start: number, peak: number, end: number) =>
  ease((t - start) / (peak - start)) * ease((end - t) / (end - peak))

export function pivot(parent: Group, x = 0, y = 0, z = 0) {
  const group = new Group()
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

// Each independently animated part is a single indexed, vertex-painted mesh.
// The same sculpt can be instanced by multiple actors without rebuilding it.
export class Sculpt {
  private vertices: number[] = []
  private colors: number[] = []
  private triangles: number[] = []

  surface(paint: Paint, segments: number, rings: number, shape: Shape, shade = 0.23) {
    const offset = this.vertices.length / 3
    const color = new Color()
    for (let j = 0; j <= rings; j++) {
      const v = j / rings
      for (let i = 0; i < segments; i++) {
        const u = i / segments
        const [x, y, z] = shape(u, v)
        this.vertices.push(x, y, z)
        color.set(typeof paint === 'number' ? paint : paint(u, v))
        color.multiplyScalar(1 + (v - 0.7) * shade)
        this.colors.push(color.r, color.g, color.b)
        if (!j) continue
        const a = offset + (j - 1) * segments + i
        const b = offset + (j - 1) * segments + (i + 1) % segments
        this.triangles.push(a, b, a + segments, b, b + segments, a + segments)
      }
    }
  }

  form(paint: Paint, center: Point, size: Point, detail = 16, warp?: Warp) {
    this.surface(paint, detail, Math.round(detail * 0.62), (u, v) => {
      const r = Math.max(0.001, Math.sin(v * Math.PI))
      const x = r * Math.sin(u * TAU)
      const y = -Math.cos(v * Math.PI)
      const z = r * Math.cos(u * TAU)
      const [a, b, c] = warp ? warp(x, y, z) : [x, y, z]
      return [center[0] + a * size[0], center[1] + b * size[1], center[2] + c * size[2]]
    })
  }

  // Curved sections with varying thickness for locks of fur, piping and whiskers.
  sweep(paint: Paint, points: Point[], width: number | ((v: number) => number), rings = 10, segments = 10) {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    const frames = curve.computeFrenetFrames(rings, false)
    const centers = curve.getSpacedPoints(rings)
    this.surface(paint, segments, rings, (u, v) => {
      const j = Math.round(v * rings)
      const radius = typeof width === 'number'
        ? width * Math.max(0.01, Math.sin(v * Math.PI) ** 0.33)
        : Math.max(0.0001, width(v))
      return centers[j]!.clone()
        .addScaledVector(frames.normals[j]!, radius * Math.cos(TAU * u))
        .addScaledVector(frames.binormals[j]!, radius * Math.sin(TAU * u)).toArray()
    }, 0)
  }

  finish() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.triangles)
    geometry.computeVertexNormals()
    return geometry
  }
}

type Build = (model: Sculpt) => void

export function part(parent: Group, name: string, build: Build, glossy = false, alternate?: Build) {
  let geometry = prototypes.get(name)
  if (!geometry) {
    const model = new Sculpt()
    build(model)
    geometry = model.finish()
    if (alternate) {
      const target = new Sculpt()
      alternate(target)
      const shape = target.finish()
      geometry.morphAttributes.position = [shape.getAttribute('position')]
      geometry.morphAttributes.normal = [shape.getAttribute('normal')]
    }
    prototypes.set(name, geometry)
  }
  const mesh = new Mesh(geometry, glossy ? enamel : satin)
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
