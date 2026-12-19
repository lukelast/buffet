import { soundBuffer, tuning, type Sample, type Instrument } from './instruments'

/** All voices on one fader, including any future notes scheduled on the audio clock. */
export class Channel {
  readonly level: GainNode
  private readonly voices = new Set<AudioScheduledSourceNode>()

  constructor(private readonly ctx: BaseAudioContext, output: AudioNode) {
    this.level = ctx.createGain()
    this.level.connect(output)
  }

  private voice(source: AudioScheduledSourceNode, pan: number, filter?: AudioNode) {
    const envelope = this.ctx.createGain()
    if (filter) source.connect(filter).connect(envelope)
    else source.connect(envelope)
    if (pan) {
      const panner = this.ctx.createStereoPanner()
      panner.pan.value = pan
      envelope.connect(panner).connect(this.level)
    } else envelope.connect(this.level)

    this.voices.add(source)
    source.onended = () => this.voices.delete(source)
    return envelope.gain
  }

  hit(at: number, id: Sample, volume: number, rate = 1, pan = 0, gate = 0) {
    const source = this.ctx.createBufferSource()
    source.buffer = soundBuffer(id)
    source.playbackRate.value = rate
    const env = this.voice(source, pan)
    env.value = volume
    source.start(at)
    if (gate > 0) {
      env.setValueAtTime(volume, at + gate).linearRampToValueAtTime(0, at + gate + 0.035)
      source.stop(at + gate + 0.04)
    }
  }

  note(at: number, instrument: Instrument, pitch: number, volume: number, gate = 0, pan = 0) {
    this.hit(at, instrument, volume, 2 ** ((pitch - tuning[instrument]) / 12), pan, gate)
  }

  glide(at: number, from: number, to: number, length: number, volume: number, wave: OscillatorType = 'sine', pan = 0) {
    const osc = this.ctx.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(from, at).exponentialRampToValueAtTime(to, at + length * 0.56)
    const env = this.voice(osc, pan)
    env.setValueAtTime(0, at)
      .linearRampToValueAtTime(volume, at + 0.006)
      .exponentialRampToValueAtTime(volume * 0.59, at + length * 0.26)
      .exponentialRampToValueAtTime(0.0001, at + length)
    osc.start(at)
    osc.stop(at + length)
  }

  whoosh(at: number, from: number, to: number, length: number, volume: number, pan = 0) {
    const air = this.ctx.createBufferSource()
    air.buffer = soundBuffer('noise')
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.1
    filter.frequency.setValueAtTime(from, at).exponentialRampToValueAtTime(to, at + length)
    const env = this.voice(air, pan, filter)
    env.setValueAtTime(0, at)
      .linearRampToValueAtTime(volume, at + length * 0.42)
      .exponentialRampToValueAtTime(0.0001, at + length)
    air.start(at, Math.random() * 0.5, length)
  }

  stop(fade: number) {
    const end = this.ctx.currentTime + fade
    this.level.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 5)
    for (const voice of this.voices) voice.stop(end)
    this.voices.clear()
  }
}

export function makeMixer(ctx: BaseAudioContext) {
  const sum = ctx.createGain()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -9
  compressor.knee.value = 8
  compressor.ratio.value = 5
  compressor.attack.value = 0.003
  compressor.release.value = 0.13
  const master = ctx.createGain()
  master.gain.value = 0.84
  sum.connect(compressor).connect(master).connect(ctx.destination)

  // A small stereo room places the instruments together without washing out the beat.
  const room = ctx.createConvolver()
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.28), ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      if (t > 0.012) data[i] = (2 * Math.random() - 1) * Math.exp(-21 * t)
    }
  }
  room.buffer = impulse
  const send = ctx.createGain()
  send.gain.value = 0.86
  sum.connect(send).connect(room).connect(compressor)

  const duck = ctx.createGain()
  duck.connect(sum)
  const score = new Channel(ctx, duck)
  score.level.gain.value = 0.62
  const fx = new Channel(ctx, sum)
  const ui = new Channel(ctx, sum)
  return { master, score, fx, ui, duck }
}
