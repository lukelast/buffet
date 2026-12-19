import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler,
  Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshPhongMaterial, PlaneGeometry, Quaternion, Shape, ExtrudeGeometry, SphereGeometry,
  SRGBColorSpace, Vector3, type Texture,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const cream = 0xffefc9
export const butter = 0xffca61
export const brass = 0xdb8b32
export const cherry = 0xee3439
export const wine = 0x972838
export const teal = 0x009995
export const deep = 0x133646
export const wood = 0x914229
export const porcelain = 0xfff8ea

const gloss = new MeshPhongMaterial({ vertexColors: true, specular: 0x48403b, shininess: 27 })
const matte = new MeshLambertMaterial({ vertexColors: true })
const box = new BoxGeometry()
const sphere = new SphereGeometry(1, 16, 12)
const cylinder = new CylinderGeometry(1, 1, 1, 24)
const identity = new Quaternion()
const plane = new PlaneGeometry()

export function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function panel(map: Texture, w: number, h: number, lit = false) {
  const material = lit ? new MeshBasicMaterial({ map, transparent: true })
    : new MeshLambertMaterial({ map, transparent: true })
  const mesh = new Mesh(plane, material)
  mesh.scale.set(w, h, 1)
  mesh.receiveShadow = !lit
  return mesh
}

export function quad(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, n = 4) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 2 * n; i++) {
    const t = i / n * Math.PI
    const s = (i % 2 === 0 ? 1 : n > 4 ? 0.52 : 0.32) * r
    c.lineTo(x + Math.sin(t) * s, y - Math.cos(t) * s)
  }
  c.fill()
}

export const softShade = () => paint(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#3c182df7')
  g.addColorStop(0.42, '#451d28bb')
  g.addColorStop(0.75, '#501c203a')
  g.addColorStop(1, '#68272700')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

let blob: CanvasTexture
export function shadow(w: number, d: number, alpha = 0.65) {
  const shade = panel(blob ??= softShade(), w, d, true)
  shade.material.opacity = alpha
  shade.material.depthWrite = false
  shade.rotation.x = -Math.PI / 2
  shade.position.y = 0.009
  return shade
}

const v = new Vector3()
const matrix = new Matrix4()
const q = new Quaternion()
const color = new Color()
const position = new Vector3()
const scale = new Vector3()
const euler = new Euler()

// Bake a group of differently colored primitives into a single indexed draw.
// Keeping the batches local to each prop also preserves frustum culling.
export class Model {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  private put(geo: BufferGeometry, tint: number, x: number, y: number, z: number,
    w = 1, h = 1, d = 1, rotation = identity) {
    matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d))
    const p = geo.getAttribute('position')
    const normal = geo.getAttribute('normal')
    const base = this.positions.length / 3
    color.setHex(tint)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix)
      this.positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).divide(scale).normalize().applyQuaternion(rotation)
      this.normals.push(v.x, v.y, v.z)
      const shade = 0.94 + v.y * 0.07
      this.colors.push(color.r * shade, color.g * shade, color.b * shade)
    }
    if (geo.index) {
      for (const i of geo.index.array) this.indices.push(base + i)
    } else {
      for (let i = 0; i < p.count; i++) this.indices.push(base + i)
    }
  }

  block(tint: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0, rz = 0, rx = 0) {
    const rotation = q.setFromEuler(euler.set(rx, 0, rz))
    if (r) this.put(new RoundedBoxGeometry(w, h, d, r > 0.09 ? 2 : 1, r), tint, x, y, z, 1, 1, 1, rotation)
    else this.put(box, tint, x, y, z, w, h, d, rotation)
  }

  ball(tint: number, x: number, y: number, z: number, w: number, h = w, d = w, rz = 0) {
    this.put(sphere, tint, x, y, z, w, h, d, q.setFromEuler(euler.set(0, 0, rz)))
  }

  disk(tint: number, x: number, y: number, z: number, r: number, h: number, top = r, tilt = 0) {
    const g = top === r ? cylinder : new CylinderGeometry(top / r, 1, 1, 24)
    this.put(g, tint, x, y, z, r, h, r, q.setFromEuler(euler.set(tilt, 0, 0)))
  }

  // A rounded plan with an independently beveled lip.
  slab(tint: number, y: number, w: number, h: number, d: number, r: number, lip = 0.02) {
    const a = w / 2 - lip
    const b = d / 2 - lip
    const s = new Shape()
    s.moveTo(-a + r, b)
    s.lineTo(a - r, b)
    s.quadraticCurveTo(a, b, a, b - r)
    s.lineTo(a, -b + r)
    s.quadraticCurveTo(a, -b, a - r, -b)
    s.lineTo(-a + r, -b)
    s.quadraticCurveTo(-a, -b, -a, -b + r)
    s.lineTo(-a, b - r)
    s.quadraticCurveTo(-a, b, -a + r, b)
    const g = new ExtrudeGeometry(s, {
      depth: h - 2 * lip, bevelThickness: lip, bevelSize: lip, bevelSegments: 2, curveSegments: 5,
    })
    this.put(g, tint, 0, y - h / 2 + lip, 0, 1, 1, 1, q.setFromEuler(euler.set(-Math.PI / 2, 0, 0)))
  }

  build(shiny = true) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    const mesh = new Mesh(geometry, shiny ? gloss : matte)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

export function mount<T extends Group | Mesh>(parent: Group, model: T, x: number, y: number, z: number, rotation = 0) {
  model.position.set(x, y, z)
  model.rotation.y = rotation
  parent.add(model)
  return model
}
