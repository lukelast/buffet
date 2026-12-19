import { Group } from 'three'
import { clamp } from '../game/map'
import { Model, brass, butter, porcelain } from './kit'
import type { Round } from '../game/round'

export class Delivery {
  readonly group = new Group()
  private lid = new Group()

  constructor() {
    const platter = new Model()
    platter.disk(brass, 0, 0.986, 0.69, 0.474, 0.08, 0.575)
    platter.disk(porcelain, 0, 1.037, 0.69, 0.56, 0.031)
    const metal = new Model()
    metal.ball(0x92adc6, 0, 0, 0, 0.495, 0.394, 0.495)
    // Keep the underside flush with the plate.
    const lid = metal.build()
    const pos = lid.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(0, pos.getY(i)))
    const trim = new Model()
    trim.disk(butter, 0, 0.017, 0, 0.508, 0.046)
    trim.disk(brass, 0, 0.421, 0, 0.049, 0.11)
    trim.ball(butter, 0, 0.472, 0, 0.096, 0.064, 0.096)
    this.lid.add(lid, trim.build())
    this.group.add(platter.build(), this.lid)
    this.group.visible = false
  }

  update(game: Round) {
    const { chefState, chefTimer, serviceProgress: progress } = game
    this.group.visible = chefState === 'delivering' || chefState === 'serving'
    if (!this.group.visible) return 0
    const carrying = chefState === 'delivering' ? clamp(1 - chefTimer / 0.39) : clamp((1 - progress) * 8)
    this.group.scale.setScalar(carrying)
    this.group.position.y = (1 - carrying) * 0.84
    const open = clamp(progress / 0.32)
    this.lid.position.set(-0.58 * open, 1.05 + open * 0.55, 0.69)
    this.lid.rotation.z = open * 1.12
    this.lid.scale.setScalar(1 - open ** 3)
    return carrying
  }
}
