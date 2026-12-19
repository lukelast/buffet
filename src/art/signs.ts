import { paint, quad, star } from './kit'

export const script = '"Pacifico", cursive'
export const heavy = '"Lilita One", sans-serif'
export const text = '"Nunito Variable", sans-serif'

export function neon(label: string, size: number) {
  return paint(1024, 320, c => {
    c.translate(512, 155)
    c.rotate(-0.045)
    c.textAlign = 'center'
    c.font = size + 'px ' + script
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.strokeStyle = '#681b26'
    c.lineWidth = 19
    c.strokeText(label, 0, 42, 812)
    c.shadowColor = '#ff4020'
    c.fillStyle = '#ff6936'
    c.shadowBlur = 55
    c.fillText(label, 0, 35, 812)
    c.fillText(label, 0, 35, 812)
    c.shadowBlur = 16
    c.fillStyle = '#fff6ae'
    c.fillText(label, 0, 35, 812)
    c.shadowColor = '#ffcf58'
    for (const sign of [-1, 1]) {
      star(c, sign * 432, -20, 42, '#fff6a8')
      star(c, sign * 400, 34, 20, '#ffaf26')
    }
  })
}

export function menuBoard(dessert: boolean) {
  return paint(768, 480, c => {
    c.fillStyle = '#15313a'
    c.fillRect(0, 0, 768, 480)
    c.strokeStyle = '#fee8bf'
    c.lineWidth = 4
    c.strokeRect(16, 16, 736, 448)
    c.textAlign = 'center'
    c.font = '68px ' + heavy
    c.fillStyle = '#ffb759'
    c.fillText(dessert ? 'SWEET TREATS' : 'HOUSE SPECIALS', 384, 100)
    const dishes = dessert ? ['Berry shortcake', 'Maple pancakes', 'Cherry soda', 'Banana split']
      : ['Double burger', 'Pepperoni pizza', 'Crispy chicken', 'Salmon sushi']
    dishes.forEach((name, i) => {
      const y = 178 + 76 * i
      c.font = '900 48px ' + text
      c.fillStyle = '#ffeec6'
      c.textAlign = 'left'
      c.fillText(name, 62, y)
      c.textAlign = 'right'
      c.fillText('0.00', 704, y)
      c.lineWidth = 4
      c.strokeStyle = '#f2f3d599'
      c.setLineDash([5, 10])
      c.beginPath()
      c.moveTo(88 + c.measureText(name).width, y - 6)
      c.lineTo(572, y - 6)
      c.stroke()
    })
  })
}

export function skyWindow(index: number) {
  return paint(768, 600, c => {
    const sky = c.createLinearGradient(0, 0, 0, 460)
    sky.addColorStop(0, '#63cfe2')
    sky.addColorStop(0.55, '#abf1ec')
    sky.addColorStop(1, '#ffe6a4')
    c.fillStyle = sky
    c.fillRect(0, 0, 768, 600)
    for (let i = 0; i < 5; i++) {
      const x = ((i * 233 + index * 90) % 870) - 80
      const y = 86 + (i * 123 + index * 31) % 195
      quad(c, x - 100, y, 235, 32, 16, '#fffce0')
      quad(c, x - 34, y - 35, 131, 66, 33, '#fffce0')
      quad(c, x - 62, y - 13, 145, 31, 14, '#fffce0')
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 98 - 50
      const y = 267 + ((i * 97 + 33 * index) % 153)
      quad(c, x, y, 99, 360, 6, i % 2 ? '#a6cdce' : '#91c7cf')
      for (let j = 0; j < 12; j++) {
        quad(c, x + 14 + j % 3 * 26, y + 18 + Math.floor(j / 3) * 32, 16, 22, 3, '#d0e4d3')
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = i * 75 - 35
      const y = 444 + Math.sin(i * 89 + index) * 56
      c.beginPath()
      c.arc(x, y + 55, 110, 0, 2 * Math.PI)
      c.fillStyle = i % 2 ? '#87be80' : '#96cb82'
      c.fill()
      c.beginPath()
      c.arc(x, y, 69, 0, 2 * Math.PI)
      c.fillStyle = i % 2 ? '#b9db82' : '#bde89a'
      c.fill()
    }
    c.save()
    c.transform(1, 0, -0.55, 1, 80, 0)
    for (const x of [240, 720]) {
      c.fillStyle = '#ffffff48'
      c.fillRect(x, 0, 96, 610)
      c.fillRect(x + 119, 0, 24, 610)
    }
    c.restore()
    const shade = c.createLinearGradient(0, 0, 0, 600)
    shade.addColorStop(0, '#227b8b66')
    shade.addColorStop(0.4, '#fff1cd00')
    shade.addColorStop(1, '#fff1cd88')
    c.fillStyle = shade
    c.fillRect(0, 0, 768, 600)
  })
}

export function poster(isBurger: boolean) {
  return paint(384, 540, c => {
    const bg = isBurger ? '#f53f36' : '#038880'
    c.fillStyle = bg
    c.fillRect(0, 0, 384, 540)
    c.save()
    c.translate(192, 290)
    for (let i = 0; i < 18; i++) {
      c.rotate(Math.PI / 9)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-30, -380)
      c.lineTo(30, -380)
      c.fillStyle = '#ffe8951d'
      c.fill()
    }
    c.restore()
    c.textAlign = 'center'
    c.font = '76px ' + heavy
    c.fillStyle = '#ffe395'
    c.fillText(isBurger ? 'STACK IT!' : 'SO FRESH', 192, 100)
    c.translate(192, 282)
    c.rotate(-0.14)
    if (isBurger) {
      quad(c, -140, 39, 280, 64, 31, '#ffae38')
      quad(c, -152, 9, 304, 57, 29, '#592326')
      quad(c, -150, -4, 300, 23, 10, '#ffe456')
      quad(c, -116, 0, 65, 32, 12, '#ffe456')
      quad(c, -137, -31, 274, 31, 15, '#ed2d23')
      for (let i = 0; i < 6; i++) quad(c, -155 + i * 48, -65, 72, 50, 25, '#a8db37')
      c.fillStyle = '#ffc461'
      c.beginPath()
      c.roundRect(-142, -133, 284, 97, [87, 87, 14, 14])
      c.fill()
      for (let i = 0; i < 8; i++) quad(c, -102 + i * 27, -79 - 28 * (i % 2), 14, 7, 4, '#fff4bb')
    } else {
      quad(c, -79, -115, 156, 245, 54, '#f74b3f')
      quad(c, 25, -169, 20, 65, 8, '#fff')
      quad(c, 31, -177, 68, 19, 7, '#fff')
      quad(c, -91, -113, 181, 28, 11, '#fff9db')
      quad(c, -73, 107, 148, 24, 10, '#fff9db')
      star(c, 0, 10, 66, '#ffe457', 5)
    }
    star(c, 143, -99, 28, '#fff6c9')
    star(c, -147, 104, 25, '#fffbfe')
    c.rotate(0.14)
    c.font = '58px ' + script
    c.fillStyle = '#fff6c9'
    c.fillText(isBurger ? 'Double up' : 'Cherry pop', 0, 197)
  })
}
