import { Raccoon } from './actors/raccoon'
import { Human } from './actors/humans'

export { Raccoon, type HeroPose } from './actors/raccoon'
export { Chef } from './actors/chef'

export const characters = [
  { id: 'raccoon', name: 'Bandit' },
  { id: 'guy', name: 'Sweaty Stan' },
  { id: 'karen', name: 'Karen' },
] as const

// Keep the title and in-game poses independent while sharing sculpted meshes.
export class Cast {
  private models = new Map<number, Raccoon | Human>()

  get(index: number) {
    let actor = this.models.get(index)
    if (!actor) {
      const { id } = characters[index]!
      actor = id === 'raccoon' ? new Raccoon() : new Human(id)
      this.models.set(index, actor)
    }
    return actor
  }
}
