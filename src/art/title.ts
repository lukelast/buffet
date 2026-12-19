import {
  CanvasTexture, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshPhongMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, type WebGLRenderer,
} from 'three'
import { makeDish, type Dish } from '../food'
import { Cast } from '../actors'
import { Model, brass, mount, paint, porcelain, shadow } from './kit'
import type { Diner } from './diner'

function table() {
  const group = new Group()
  const gingham = paint(1024, 256, c => {
    c.fillStyle = '#fff5d8'
    c.fillRect(0, 0, 1024, 256)
    c.fillStyle = '#f12631b5'
    for (let i = 0; i < 32; i += 2) {
      c.fillRect(i * 32, 0, 32, 256)
      c.fillRect(0, i * 32, 1024, 32)
    }
  })
  const cloth = new Mesh(new PlaneGeometry(8, 2), new MeshPhongMaterial({ map: gingham }))
  cloth.rotation.x = -Math.PI / 2
  cloth.position.set(-0.9, 0.34, 1.57)
  cloth.receiveShadow = true
  group.add(cloth)
  const plates = new Model()
  function dish(name: Dish, x: number, z: number, size: number, yaw: number) {
    const food = makeDish(name)
    food.scale.setScalar(size)
    mount(group, food, x, 0.42, z, yaw)
    plates.disk(porcelain, x, 0.377, z, size * 0.51, 0.08, size * 0.624)
    plates.disk(brass, x, 0.414, z, size * 0.602, 0.008)
    plates.disk(porcelain, x, 0.417, z, size * 0.583, 0.006)
    mount(group, shadow(size * 1.6, size * 1.58, 0.52), x, 0.341, z)
    mount(group, shadow(size * 1.1, size, 0.63), x, 0.421, z)
  }
  dish('pancakes', 0.7, 1.03, 0.74, -0.45)
  dish('pizza', -0.08, 1.37, 0.68, -0.48)
  dish('cake', -0.83, 1.07, 0.64, 0.18)
  dish('chicken', -1.84, 1.44, 0.52, 0.1)
  dish('sushi', -2.36, 1.12, 0.6, 0.3)
  group.add(plates.build())
  return group
}

export class Title {
  private stage = new Scene()
  private camera = new PerspectiveCamera(32, 1, 0.05, 50)
  private cast = new Cast()
  private portrait = this.cast.get(0)
  private burger = makeDish('burger')
  private swap = 0
  private direction = 0
  private background = new CanvasTexture(document.createElement('canvas'))
  private time = 0
  private width = 0
  private height = 0

  constructor() {
    const main = new DirectionalLight(0xffecce, 2.25)
    main.position.set(-2, 4, 3)
    main.castShadow = true
    main.shadow.mapSize.set(1024, 1024)
    Object.assign(main.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 13 })
    main.shadow.normalBias = 0.008
    main.shadow.bias = -0.00035
    main.shadow.radius = 3
    const edge = new DirectionalLight(0xffc25c, 3)
    edge.position.set(0.55, 1, -2)
    const fill = new HemisphereLight(0xfff6fa, 0xffccba, 1.83)
    this.burger.scale.setScalar(0.58)
    this.portrait.serving.add(this.burger)
    this.portrait.root.rotation.y = -0.38
    this.stage.add(this.portrait.root, main, fill, edge, table())
    this.background.colorSpace = SRGBColorSpace
    this.stage.background = this.background
  }

  select(index: number, direction: number) {
    this.stage.remove(this.portrait.root)
    this.portrait = this.cast.get(index)
    this.portrait.serving.add(this.burger)
    this.stage.add(this.portrait.root)
    this.direction = direction
    this.swap = direction && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0
  }

  private compose(renderer: WebGLRenderer, diner: Diner, w: number, h: number) {
    const aspect = w / h
    const tall = aspect <= 1
    const frame = tall ? Math.max(5.1, 2.28 / aspect) : Math.max(2.34, 3.98 / aspect)
    const distance = 3.78
    const camera = this.camera
    camera.position.set(0, 1.51, distance)
    camera.lookAt(0, 1.11, 0)
    camera.fov = MathUtils.radToDeg(Math.atan(frame / (2 * distance)) * 2)
    camera.setViewOffset(w, h, tall ? -0.052 * w : -0.244 * w, tall ? -0.078 * h : 0, w, h)

    // Freeze and defocus the distant dining room. The mascot, food and title
    // stay live and crisp, without paying for depth of field every frame.
    const background = new PerspectiveCamera(44, aspect, 0.05, 60)
    background.position.set(-6.1, 2.35, 0.6)
    background.lookAt(-0.15, 2.82, -10)
    background.rotateZ(0.031)
    diner.update(background)
    renderer.render(diner.scene, background)
    this.background.dispose()
    const canvas = this.background.image as HTMLCanvasElement
    canvas.width = Math.round(Math.min(w, 1152))
    canvas.height = Math.round(canvas.width / aspect)
    const c = canvas.getContext('2d')!
    c.filter = 'blur(' + Math.max(3, canvas.width * 0.0046) + 'px) saturate(1.1) brightness(.86)'
    c.drawImage(renderer.domElement, -16, -16, canvas.width + 32, canvas.height + 32)
    this.background.needsUpdate = true
    this.width = w
    this.height = h
  }

  show(renderer: WebGLRenderer, diner: Diner, dt: number) {
    const { width, height } = renderer.domElement
    if (width !== this.width || height !== this.height) this.compose(renderer, diner, width, height)
    this.time += dt
    this.swap = Math.max(0, this.swap - dt * 2.68)
    const arrival = this.swap ** 3
    this.portrait.root.rotation.y = -0.38 + this.direction * arrival * 0.95
    this.portrait.root.scale.setScalar(1 - 0.19 * arrival + 0.04 * Math.sin(this.swap * Math.PI * 2))
    this.portrait.update({
      time: this.time, dt, fullness: 0.34, speed: 0, dash: 0, bite: -1, sick: 0, hurt: 0, celebrate: 0, title: true,
    })
    renderer.render(this.stage, this.camera)
  }
}
