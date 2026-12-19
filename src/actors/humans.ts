import { Group, Object3D, Vector3 } from 'three'
import { bitePose } from './bite'
import { features } from './humanFace'
import { clamp, ease, part, pivot, pulse, sides } from './model'
import type { HeroPose } from './raccoon'
import { hand, leg, outfit, shoe, sleeve } from './wardrobe'

const down = new Vector3(0, -1, 0)
const delta = new Vector3()

function armsAndLegs(root: Group, spine: Group, lady: boolean) {
  const key = lady ? 'karen ' : 'guy '
  return sides.map(s => ({
    s,
    shoe: part(root, key + 'shoe', m => shoe(m, lady)),
    shin: part(root, key + 'leg', m => leg(m, lady)),
    arm: part(spine, key + 'sleeve', m => sleeve(m, lady, false), false, m => sleeve(m, lady, true)),
    palm: part(spine, key + 'hand', m => hand(m, lady), false, m => hand(m, lady, true)),
  }))
}

/** Both humans share a rig and the same food and portrait anchors as the raccoon. */
export class Human {
  readonly root = new Group()
  readonly mouth = new Object3D()
  private readonly spine = pivot(this.root)
  readonly serving = pivot(this.spine)
  private readonly head = pivot(this.spine)
  private readonly body = pivot(this.spine)
  private readonly lady: boolean
  private readonly face
  private readonly limbs
  private readonly hem
  private phase = 0

  constructor(id: 'guy' | 'karen') {
    this.lady = id === 'karen'
    this.face = features(this.head, this.lady)
    this.limbs = armsAndLegs(this.root, this.spine, this.lady)
    this.hem = outfit(this.body, this.lady)
    this.head.add(this.mouth)
    this.update({ time: 0, dt: 0, fullness: 0.24, speed: 0, dash: 0, bite: -1,
      sick: 0, hurt: 0, celebrate: 0, title: false })
  }

  update(pose: HeroPose) {
    const { time, dt, speed, dash, bite, sick, hurt, title, celebrate, wash = 0 } = pose
    const f = clamp(pose.fullness)
    const lady = this.lady
    const breath = Math.sin(time * (lady ? 3.24 : 4.13))
    this.phase += dt * speed * (17.7 - 2.6 * f + dash * 7)
    const step = speed * Math.sin(this.phase)
    const lift = speed * Math.cos(this.phase)
    const { oomph = 0, side = 1 } = pose
    const { draw, open, chomp, gulp: swallow, chew, scoop, delight, fling, wobble: settle } = bitePose(bite, oomph)
    const arc = 4 * scoop * (1 - scoop)
    const anticipate = ease(bite / 0.161) * ease((1 - bite) / 0.206)
    const joy = celebrate * (0.5 + 0.5 * Math.sin(time * 11))
    const lurch = sick * (0.5 + 0.5 * Math.sin(time * 16))
    const starve = (1 - ease(f / 0.135)) * (1 - clamp(anticipate + sick + hurt + dash + wash))
    const reach = clamp(scoop + celebrate + 0.84 * hurt + 0.18 * swallow)
    const bounce = 0.063 * step ** 2 + 0.013 * breath + joy * 0.148 - draw * 0.09 - chomp * 0.069 + chew * 0.054 - 0.068 * lurch
    const squash = 1 + 0.087 * chomp + 0.024 * Math.abs(lift) - 0.016 * Math.abs(step) - 0.061 * swallow
    const girth = (0.228 + 0.782 * f) * (1 + 0.195 * swallow + 0.018 * breath)
    const height = 0.406 + 0.349 * f
    const center = 0.292 - 0.068 * f + height
    const shoulder = center + 0.467 * height
    const faceY = 1.196 + 0.631 * f
    const headSize = 0.964 + 0.126 * f
    const tilt = Math.sin(2 * time)

    this.spine.position.set((lady ? 0.052 : 0.032) * step, bounce, 0)
    this.spine.rotation.set(0.091 * speed + 0.153 * dash + 0.065 * sick + 0.172 * lurch - 0.176 * hurt +
      0.117 * starve - 0.08 * open + 0.096 * chomp + 0.048 * wash, -0.104 * step + (title ? 0.072 * tilt : 0),
      0.038 * step + side * (0.12 * draw - 0.082 * chomp) + 0.091 * sick * Math.sin(time * 9) + (0.116 * hurt + 0.035 * starve) * Math.sin(time * 19))
    this.spine.scale.set(squash, 1 / squash, squash)
    // The belly settles a beat after the bite and lags the torso on each step.
    const wobble = 0.089 * settle + 0.022 * step * lift * f
    this.body.position.set(-0.033 * lift * f, center + 0.019 * wobble, 0)
    this.body.scale.set(girth * (1 - wobble), height * (1 + wobble), girth * (0.986 - wobble))
    this.body.rotation.z = -0.034 * f * (lift + step)
    this.hem(f + 0.023 * swallow - 0.014 * settle)
    this.head.position.set(0, faceY + 0.054 * open, 0.043 + 0.076 * chomp + 0.264 * f ** 1.58)
    this.head.scale.set(headSize * (1 + 0.21 * chomp + 0.114 * chew + 0.049 * swallow), headSize * (1 + 0.14 * open - 0.078 * chomp), headSize)
    this.head.rotation.set(-0.053 - 0.285 * anticipate - 0.177 * open + 0.117 * chomp - 0.102 * swallow -
      0.072 * speed - 0.066 * sick - 0.18 * celebrate + 0.127 * wash + (title ? -0.05 + 0.029 * breath : 0),
      side * (0.19 * open - 0.12 * swallow) + 0.071 * step - 0.045 * sick * Math.sin(time * 28) + (title ? 0.104 : 0),
      -0.048 * step + 0.054 * tilt + (title ? (lady ? 0.092 : -0.078) : 0))
    this.mouth.position.set(0, -0.165 - 0.051 * open, lady ? 0.414 : 0.447)

    const { hair, grin, gaze, blink, dazed, brows, drops } = this.face
    const shut = Math.max(pulse((time + 0.29) % 3.24, 0.92, 0.991, 1.082), delight)
    dazed.visible = sick > 0.14 || hurt > 0.112
    gaze.visible = shut < 0.401 && !dazed.visible
    gaze.scale.y = 1 - 0.57 * shut - 0.162 * starve
    blink.visible = !gaze.visible && !dazed.visible
    const grimace = clamp(starve + 0.941 * hurt + 0.768 * sick + 0.48 * chomp + 0.38 * chew)
    grin.morphTargetInfluences![0] = (1 - grimace) * clamp(open + 0.52 * fling + 0.45 * celebrate +
      0.787 * lurch + (title ? (lady ? 0.19 : 0.52) + 0.071 * breath : 0))
    grin.morphTargetInfluences![1] = grimace
    hair.scale.y = 1 + 0.049 * lift + 0.129 * swallow - 0.059 * chomp + 0.025 * joy
    hair.rotation.z = (lady ? 0.054 : 0.018) * (step - 0.79 * sick * Math.sin(time * 12))
    for (const { s, brow } of brows) {
      const arch = lady ? s * (0.009 + 0.008 * tilt) : 0.002 * s * breath
      brow.position.set(s * 0.152, (lady ? 0.182 : 0.151) + arch + 0.012 * open - 0.014 * hurt,
        (lady ? 0.338 : 0.357) - arch * 0.52)
      brow.rotation.z = s * ((lady ? 0.313 : -0.093) + 0.283 * hurt + 0.12 * dash - 0.147 * open - 0.511 * starve)
    }
    // Beads form by the headband, run down the cheek and fly off on a sprint.
    for (const { bead, s, rear, phase } of drops) {
      const t = (time * (rear ? 0.842 : 0.689) + phase) % 1
      const fly = ease((t - 0.23) / 0.765) * (0.094 + 0.377 * speed + 0.129 * dash)
      bead.position.set(s * ((rear ? 0.412 : 0.344) + fly), (rear ? 0.013 : 0.128) - 0.317 * t ** 1.65 +
        Math.sin(t * Math.PI) * 0.163 * speed, rear ? -0.224 - 0.77 * fly : 0.249)
      bead.rotation.set(rear ? 0.29 : 0.014, rear ? s * 2.71 : s * 0.53, s * (0.24 + 0.53 * speed))
      bead.scale.setScalar((0.952 + 0.291 * f + 0.174 * dash) * ease(t / 0.18) * ease((1 - t) / 0.211))
    }

    this.serving.visible = title
    for (const { s, shoe, shin, arm, palm } of this.limbs) {
      const heel = Math.max(0, s * lift)
      shoe.position.set(s * (0.146 + 0.222 * f), 0.004 * speed + 0.174 * heel + 0.064 * step ** 2 + 0.13 * joy,
        s * 0.338 * step)
      shoe.rotation.set(0.297 * heel - 0.315 * step * s, s * 0.128, 0)
      shoe.scale.setScalar(0.904 + 0.274 * f)
      shoe.scale.y += 0.129 * speed
      // Anchor the leg at the moving hip and the opposite end inside the
      // sneaker, even when the smallest hero leans far into a dash.
      shin.position.set(s * (0.119 + 0.248 * f), center - 0.604 * height, 0.063 * girth)
        .multiply(this.spine.scale).applyQuaternion(this.spine.quaternion).add(this.spine.position)
      delta.set(0, 0.094, -0.024).multiply(shoe.scale).applyQuaternion(shoe.quaternion)
        .add(shoe.position).sub(shin.position)
      shin.scale.set(shoe.scale.x, delta.length(), shoe.scale.z)
      shin.quaternion.setFromUnitVectors(down, delta.normalize())

      arm.position.set(s * girth * 0.887, shoulder - 0.028, 0)
      palm.position.set(
        s * ((girth + 0.108 + speed * 0.044) * (1 - reach) + (0.205 + 0.171 * f + 0.185 * open) * scoop +
          (0.682 + 0.45 * f) * (reach - scoop) + (0.112 + f * 0.245) * arc),
        (shoulder - 0.435 + 0.078 * step * step) * (1 - reach) + (faceY - 0.189 + open * 0.062) * scoop +
          (faceY + 0.077 + 0.071 * joy) * (reach - scoop) - 0.097 * arc,
        (0.053 - 0.33 * step * s - 0.312 * dash) * (1 - reach) + (0.52 + 0.45 * f) * scoop +
          0.156 * (reach - scoop) + 0.142 * arc)
      palm.position.lerp(delta.set(s * (0.75 + 0.54 * f), faceY + (lady ? 0.19 : -0.18) * s * side, 0.24), fling)
      palm.scale.setScalar((0.984 + 0.288 * f) * (1 + 0.12 * fling))
      palm.scale.x *= s
      palm.rotation.set(-2.773 + 2.472 * reach + 0.21 * step * s,
        -s * (1.362 - 1.26 * reach + 1.214 * scoop), -s * reach * 0.273)
      palm.rotation.x += 2.58 * fling
      palm.rotation.y += s * 1.25 * fling
      palm.rotation.z -= s * 0.43 * fling
      palm.morphTargetInfluences![0] = fling
      if (starve > 0) {
        palm.position.lerp(delta.set(s * 0.105, center - 0.058 + 0.022 * s * breath, girth + 0.049), starve)
        palm.rotation.x += 2.47 * starve
        palm.rotation.y -= s * 1.499 * starve
      }
      if (wash > 0) {
        palm.position.lerp(delta.set(s * 0.079, 1.31 + s * Math.sin(time * 24) * 0.048,
          girth + 0.32 + s * Math.cos(time * 24) * 0.063), wash)
        palm.rotation.x += (-0.84 - palm.rotation.x) * wash
        palm.rotation.y += (-s * 1.52 - palm.rotation.y) * wash
        palm.rotation.z += (s * 0.21 - palm.rotation.z) * wash
      }
      if (title) {
        if (s < 0) {
          palm.position.set(-0.608 - 0.16 * f, faceY - 0.303 + breath * 0.022, 0.544 + 0.33 * f)
          palm.rotation.set(-1.38, 0.03, -2.18)
          this.serving.position.copy(palm.position)
          this.serving.position.y += 0.06
          this.serving.rotation.set(0.043, 0.35, 0.036 * breath)
        } else {
          palm.position.set(0.729 + 0.116 * f, faceY - (lady ? 0.16 : 0.094) + Math.sin(time * 4) * 0.048, 0.353)
          palm.rotation.set(-0.057, lady ? -0.797 : -0.343, -0.126 + (lady ? 0.23 : 0.423) * Math.sin(time * 6))
          palm.scale.multiplyScalar(1.234)
          palm.morphTargetInfluences![0] = 1
        }
      }
      delta.subVectors(palm.position, arm.position)
      arm.scale.set(s * (1 + 0.263 * f), delta.length(), 1 + 0.263 * f)
      arm.quaternion.setFromUnitVectors(down, delta.normalize())
      arm.morphTargetInfluences![0] = clamp(scoop * (0.364 + 0.636 * f) + 0.58 * starve + 0.918 * wash)
    }
  }
}
