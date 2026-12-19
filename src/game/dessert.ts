// Horizontal positions and widths are measured in whole dessert layers.
export const goodRadius = 0.42
export const perfectRadius = 0.14
export const drops = 2
const rail = 1.34
const fallTime = 0.13
type Layer = { x: number; width: number }
type Landing = 'perfect' | 'bite' | 'miss'

export class Dessert {
  layers: Layer[] = [{ x: 0, width: 1 }]
  x = -rail
  private remaining = 0
  impact: (Layer & { age: number; grade: Landing }) | null = null
  private velocity = 2

  get top() { return this.layers[this.layers.length - 1]! }
  get placed() { return this.layers.length - 1 }
  get falling() { return this.remaining > 0 }
  get fall() { return this.falling ? 1 - this.remaining / fallTime : 0 }
  get reserved() { return this.placed > 0 || this.falling }

  reset(seed: number) {
    this.layers = [{ x: [0, -0.24, 0.24][seed % 3]!, width: 1 }]
    this.velocity = seed % 2 ? -2 : 2
    this.x = -Math.sign(this.velocity) * rail
    this.remaining = 0
    this.impact = null
  }

  drop() {
    this.remaining = fallTime
  }

  // Freeze the horizontal aim at the instant the button is pressed.
  tick(dt: number): Landing | null {
    if (this.impact) this.impact.age += dt
    if (!this.falling) {
      this.x += this.velocity * dt
      if (Math.abs(this.x) >= rail) {
        this.x = Math.sign(this.x) * (2 * rail - Math.abs(this.x))
        this.velocity *= -1
      }
      return null
    }
    this.remaining = Math.max(0, this.remaining - dt)
    if (this.falling) return null

    const { x, width } = this.top
    const offset = this.x - x
    const error = Math.abs(offset) / width
    const grade = error <= perfectRadius ? 'perfect' : error <= goodRadius ? 'bite' : 'miss'
    this.impact = { x: this.x, width, age: 0, grade }
    if (grade === 'miss') return grade

    // Snap a bullseye into place. Otherwise only the overlap supports the next drop.
    this.layers.push(grade === 'perfect' ? this.top :
      { x: x + offset / 2, width: width - Math.abs(offset) })
    if (this.placed < drops) {
      this.x = Math.sign(this.velocity) * rail
      this.velocity = -Math.sign(this.velocity) * 2.72
    }
    return grade
  }
}
