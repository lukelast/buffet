import { star } from '../art/kit'

// Letter the marquee at high resolution after the local fonts finish loading.
export function drawLogo(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const ink = '#261b33'
  const light = '#fff8df'
  canvas.width = 1500
  canvas.height = 1040
  c.scale(2, 2)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.translate(374, 257)
  c.rotate(-0.082)
  c.textAlign = 'center'
  c.font = '167px "Titan One"'

  function word(text: string, width: number, y: number, depth: number, stroke: number, color: string | CanvasGradient) {
    const widths = [...text].map(letter => c.measureText(letter).width)
    const advance = widths.reduce((a, b) => a + b, 0)
    c.save()
    c.scale(width / advance, 1.19)
    let x = -advance / 2
    for (const [i, w] of widths.entries()) {
      const a = (x + w / 2) / advance
      c.save()
      c.translate(x + w / 2, y + a ** 2 * 44 + depth + [4, -1, 2, -3, 0, 4][i]!)
      c.rotate(a * 0.24 + (i % 2 === 0 ? -0.026 : 0.028))
      c.scale(0.944, 1)
      const glyph = text.charAt(i)
      if (stroke) {
        c.strokeStyle = color
        c.lineWidth = stroke
        c.strokeText(glyph, 0, 0)
      }
      c.fillStyle = color
      c.fillText(glyph, 0, 0)
      c.restore()
      x += w
    }
    c.restore()
  }

  const rows = [['BUFFET', 583, -73], ['BANDIT', 616, 71]] as const
  for (const [t, w, y] of rows) {
    word(t, w, y, 14, 44, ink)
    word(t, w, y, 5, 44, ink)
    word(t, w, y, 0, 41, ink)
  }
  for (const [t, w, y] of rows) {
    const first = t === 'BUFFET'
    const fill = c.createLinearGradient(0, -117, 0, 0)
    fill.addColorStop(0, first ? '#fff69e' : '#ffffff')
    fill.addColorStop(0.5, first ? '#ffce30' : '#fff9e4')
    fill.addColorStop(0.51, first ? '#ffbc15' : '#fff0c6')
    fill.addColorStop(1, first ? '#ff8d15' : '#ffdf95')
    word(t, w, y, 10, 9, first ? '#c93a1e' : '#d5552c')
    word(t, w, y, 4, 6, first ? '#f86616' : '#ff8e35')
    word(t, w, y, -1, 3.5, light)
    word(t, w, y, 1, 0, fill)
  }
  // Enamel ribbon under the two lines.
  function ribbon() {
    c.beginPath()
    c.moveTo(-218, 109)
    c.quadraticCurveTo(0, 81, 216, 110)
    c.lineTo(203, 148)
    c.lineTo(223, 188)
    c.quadraticCurveTo(0, 157, -219, 188)
    c.lineTo(-199, 150)
    c.closePath()
  }
  c.save()
  c.translate(0, 3)
  c.lineWidth = 19
  c.strokeStyle = ink
  ribbon()
  c.stroke()
  c.fillStyle = '#a72530'
  c.fill()
  c.translate(0, -8)
  ribbon()
  c.fillStyle = '#f43836'
  c.fill()
  c.font = '42px "Pacifico"'
  c.fillStyle = '#fff9ce'
  c.fillText('Eat till you pop!', 0, 150)
  for (const x of [-172, 172]) star(c, x, 136, 16, '#ffeb75')
  c.restore()
  for (const [x, y, size, flip] of [[-298, -184, 42, -1], [299, -181, 36, 1]] as const) {
    c.save()
    c.translate(x, y)
    c.rotate(flip * 0.36)
    star(c, 0, 0, size, '#ffd227', 5)
    c.strokeStyle = ink
    c.lineWidth = 11
    c.stroke()
    c.fill()
    star(c, -7, -7, size * 0.24, light)
    c.restore()
  }
  star(c, -341, -119, 16, '#fff4a3')
  star(c, 341, -138, 20, '#fff4a3')
}
