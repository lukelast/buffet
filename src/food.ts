import type { Group } from 'three'
import { DishMesh } from './food/mesh'
import { burger } from './food/burger'
import { cake } from './food/cake'
import { chicken } from './food/chicken'
import { pancakes } from './food/pancakes'
import { pizza } from './food/pizza'
import { sushi } from './food/sushi'

export type Dish = 'burger' | 'pizza' | 'cake' | 'pancakes' | 'chicken' | 'sushi'

const recipes: Record<Dish, (b: DishMesh) => void> = {
  burger, pizza, cake, pancakes, chicken, sushi,
}
const dishes = new Map<string, Group>()

/** Dishes rest at y=0 and span one unit on their longest horizontal axis.
 * Instances share their geometry and material. Use lowDetail for serving trays.
 */
export function makeDish(dish: Dish, lowDetail = false): Group {
  const key = dish + (lowDetail ? '-small' : '')
  let model = dishes.get(key)
  if (!model) {
    const b = new DishMesh(lowDetail)
    recipes[dish](b)
    model = b.finish()
    model.name = key
    dishes.set(key, model)
  }
  return model.clone()
}
