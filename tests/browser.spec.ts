import { expect, test, type Page } from '@playwright/test'

const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const log: string[] = []
  errors.set(page, log)
  page.on('pageerror', error => log.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /GL_INVALID_|WebGL:/.test(message.text())) log.push(message.text())
  })
  page.on('response', response => {
    if (response.status() >= 400) log.push(response.status() + ' ' + response.url())
  })
  await page.goto('/')
  await expect(page.locator('#start')).toBeVisible({ timeout: 12000 })
})

test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([])
})

// Read pixels while the WebGL framebuffer still contains this frame.
async function sceneColors(page: Page) {
  return page.evaluate(() => new Promise<number>(resolve => {
    requestAnimationFrame(() => {
      const game = document.querySelector<HTMLCanvasElement>('#world')!
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.drawImage(game, 0, 0, 80, 50)
      const pixels = ctx.getImageData(0, 0, 80, 50).data
      const colors = new Set<number>()
      for (let i = 0; i < pixels.length; i += 4) {
        colors.add(pixels[i]! * 65536 + pixels[i + 1]! * 256 + pixels[i + 2]!)
      }
      resolve(colors.size)
    })
  }))
}

test('menu, instructions, sound settings, resize, pause and retry', async ({ page }) => {
  expect(await sceneColors(page)).toBeGreaterThan(200)
  await page.getByRole('button', { name: 'How to play' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Stack desserts')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Mute music' }).click()
  await page.keyboard.press('m')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Unmute sound' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Unmute music' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#hud')).toBeVisible()
  await page.setViewportSize({ width: 1024, height: 740 })
  await expect(page.locator('#world')).toHaveAttribute('width', '1024')
  expect(await sceneColors(page)).toBeGreaterThan(200)
  await page.keyboard.press('Escape')
  await expect(dialog).toContainText('Paused')
  const frozen = await page.locator('#needle').getAttribute('style')
  await page.keyboard.press('w')
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(dialog).toContainText('Eat till you pop!')
  await page.keyboard.press('Escape')
  await expect(page.locator('#needle')).toHaveAttribute('style', frozen!)
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page.locator('#needle')).not.toHaveAttribute('style', frozen!)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Restart' }).click()
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '24')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(dialog).toContainText('Paused')
  await page.getByRole('button', { name: 'Main menu' }).click()
  await expect(page.locator('#start')).toBeVisible()
})

async function waitForPerfectBite(page: Page) {
  await page.waitForFunction(() => {
    const bar = document.getElementById('timing')!
    if (bar.hidden || bar.classList.contains('locked')) return false
    const pin = document.querySelector('#needle')!.getBoundingClientRect()
    const gold = document.querySelector('#perfect')!.getBoundingClientRect()
    return Math.abs(pin.x + pin.width / 2 - gold.x - gold.width / 2) < gold.width * 0.28
  })
}

async function waitForDrop(page: Page, layer: number) {
  await page.waitForFunction(n => {
    if (!document.getElementById('drop-count')!.textContent?.includes('Drop ' + n)) return false
    const arrow = document.querySelector('#drop-arrow')!.getBoundingClientRect()
    const gold = document.querySelector('#drop-gold')!.getBoundingClientRect()
    return arrow.width > 0 && Math.abs(arrow.x + arrow.width / 2 - gold.x - gold.width / 2) < gold.width * 0.25
  }, layer)
}

test('reduced motion keeps the bite and reward without the rush effect', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('#start').click()
  await waitForPerfectBite(page)
  await page.keyboard.press('Space')
  await expect(page.locator('#timing')).toHaveClass(/locked/)
  await expect(page.locator('#rush')).toBeHidden()
  await expect(page.locator('#toast.meal em')).toContainText(/\+[46]%/)
  await expect(page.locator('#stock .used')).toHaveCount(1)
})

test('play actual bite timing, move to dessert, stack and dash', async ({ page }) => {
  await page.locator('#start').click()
  await waitForPerfectBite(page)
  await page.keyboard.press('Space')
  await expect(page.locator('#rush')).toBeVisible()
  await expect(page.locator('#stock .used')).toHaveCount(1)
  await expect(page.locator('#toast.meal strong')).toContainText(/Yum|Perfect/)
  await expect(page.locator('#timing')).not.toHaveClass(/locked/)
  await expect(page.locator('#rush')).toBeHidden()
  await page.keyboard.down('d')
  await expect(page.locator('#stack-track')).toBeVisible()
  await page.keyboard.up('d')
  await expect(page.locator('#bite-label')).toContainText('Cake')
  await expect(page.locator('#drop-count')).toHaveText('Drop 1 of 2')
  await waitForDrop(page, 1)
  await page.keyboard.press('Space')
  await expect(page.locator('#lower-layer')).toBeVisible()
  await expect(page.locator('#stock .used')).toHaveCount(0)
  await waitForDrop(page, 2)
  await page.mouse.click(460, 440)
  await expect(page.locator('#stock .used')).toHaveCount(1)
  await expect(page.locator('#combo')).toContainText('2×')
  await page.keyboard.down('a')
  await page.keyboard.press('Shift')
  await expect(page.locator('#dash-status')).toHaveClass(/wait/)
  await page.keyboard.up('a')
  await expect(page.locator('#stack-track')).not.toBeVisible()
})

test('the third catch opens Banned and Play again starts a live round', async ({ page }) => {
  test.setTimeout(65000)
  await page.locator('#start').click()
  // Clear two trays to survive hunger through all three chases.
  for (let i = 1; i <= 3; i++) {
    await waitForPerfectBite(page)
    await page.keyboard.press('Space')
    await expect(page.locator('#stock .used')).toHaveCount(i)
  }
  await page.keyboard.down('a')
  await expect(page.locator('#bite-label')).toContainText('Pizza')
  await page.keyboard.up('a')
  for (let i = 1; i <= 3; i++) {
    await waitForPerfectBite(page)
    await page.keyboard.press('Space')
    await expect(page.locator('#stock .used')).toHaveCount(i)
  }
  await expect(page.locator('#strikes')).toContainText('Last chance', { timeout: 26000 })
  await expect(page.locator('#toast')).toContainText('Banned!', { timeout: 20000 })
  await expect(page.getByRole('dialog', { name: 'Banned!' })).toBeVisible()
  await page.getByRole('button', { name: 'Play again' }).click()
  await expect(page.locator('#strikes')).toBeHidden()
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '24')
  await waitForPerfectBite(page)
  await page.keyboard.press('Space')
  await expect(page.locator('#stock .used')).toHaveCount(1)
})

test('cycle through live character previews, save the choice and keep it after a round', async ({ page }) => {
  const name = page.locator('#character')
  await expect(name).toHaveText('Bandit')
  await page.getByRole('button', { name: 'Next character' }).click()
  await expect(name).toHaveText('Sweaty Stan')
  expect(await sceneColors(page)).toBeGreaterThan(200)
  await page.keyboard.press('ArrowRight')
  await expect(name).toHaveText('Karen')
  await page.reload()
  await expect(name).toHaveText('Karen')
  await page.keyboard.press('Enter')
  expect(await sceneColors(page)).toBeGreaterThan(200)
  await page.keyboard.press('Escape')
  await page.locator('#quit').click()
  await expect(name).toHaveText('Karen')
  await page.getByRole('button', { name: 'Previous character' }).click()
  await expect(name).toHaveText('Sweaty Stan')
})

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })

  test('small portrait and landscape layouts keep buttons clear of timing bar', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('buffet.record', '83.37')
      localStorage.setItem('buffet.stars', '3')
    })
    await page.reload()
    await expect(page.locator('#record')).toContainText('1:23.37')
    await expect(page.locator('#medals')).toHaveText('★★★')
    const record = (await page.locator('#record').boundingBox())!
    const options = (await page.locator('#settings').boundingBox())!
    expect(record.x + record.width).toBeLessThan(options.x)
    await page.locator('#instructions').tap()
    await expect(page.locator('#primary')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.locator('#primary')).toBeInViewport({ ratio: 1 })
    await page.locator('#primary').tap()
    await expect(page.locator('#stick')).toBeVisible()
    for (const size of [{ width: 844, height: 390 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(size)
      const a = (await page.locator('#track').boundingBox())!
      const b = (await page.locator('#dash').boundingBox())!
      expect(a.x + a.width < b.x || a.y + a.height < b.y).toBeTruthy()
    }
    await page.locator('#bite').tap()
    await expect(page.locator('#toast')).toBeVisible()
    await page.locator('#suspend').tap()
    await page.locator('#pause-audio').tap()
    await expect(page.locator('#pause-audio')).toHaveClass(/off/)
    await page.locator('#primary').tap()
    await page.locator('#dash').tap()
    await expect(page.locator('#dash')).toHaveClass(/wait/)
  })

  test('reach the bathroom, wash with the touch button and pause the multiplier', async ({ page }) => {
    await page.locator('#next').tap()
    await expect(page.locator('#character')).toHaveText('Sweaty Stan')
    await page.locator('#start').tap()
    await page.keyboard.down('d')
    await expect(page.locator('#timer')).toHaveText('0:02')
    await page.keyboard.up('d')
    await page.keyboard.down('w')
    const wash = page.getByRole('button', { name: 'Wash hands' })
    await expect(wash).toBeVisible({ timeout: 8500 })
    await page.keyboard.up('w')
    await wash.tap()
    await expect(page.locator('#soap')).toBeVisible()
    await expect(page.locator('#boost')).toContainText('12s')
    await page.locator('#suspend').tap()
    await expect(page.locator('#modal')).toContainText('Paused')
    const frozen = await page.locator('#boost').innerText()
    await page.waitForTimeout(1100)
    await expect(page.locator('#boost')).toHaveText(frozen)
    await page.locator('#primary').tap()
    await expect(page.locator('#boost')).not.toHaveText(frozen)
    await expect(page.locator('#sink')).toContainText('Ready in')
    await page.keyboard.press('Escape')
    await page.locator('#restart').tap()
    await expect(page.locator('#boost')).toBeHidden()
    await expect(page.locator('#sink')).toBeHidden()
  })

  test('tap through a burger tray, dodge the manager, and race for the gold refill', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await page.locator('#start').tap()
    const tapBite = async () => {
      await waitForPerfectBite(page)
      await page.locator('#bite').tap()
    }
    for (let i = 1; i <= 3; i++) {
      await tapBite()
      await expect(page.locator('#stock .used')).toHaveCount(i)
    }
    await expect(page.locator('#warning')).toContainText('Manager spotted')
    await expect(page.locator('#manager-pin')).toBeVisible()
    await expect(page.locator('#warning')).toHaveClass(/urgent/, { timeout: 10000 })
    await page.locator('#dash').tap()
    await expect(page.locator('#toast')).toContainText('Escaped')
    await expect(page.locator('#strikes')).toBeHidden()
    await page.keyboard.down('a')
    await expect(page.locator('#gold-bite')).toBeVisible({ timeout: 1800 })
    await page.keyboard.up('a')
    await tapBite()
    await expect(page.locator('#toast')).toContainText('Gold plate')
    await expect(page.locator('#gold-bite')).toBeHidden()
  })

  test('tap to stack pancakes, with the drop button clear of the target', async ({ page }) => {
    await page.locator('#start').tap()
    await page.keyboard.down('d')
    await expect(page.locator('#timer')).toHaveText('0:02')
    await page.keyboard.up('d')
    await page.keyboard.down('w')
    await expect(page.locator('#timer')).toHaveText('0:04')
    await page.keyboard.up('w')
    await page.keyboard.down('a')
    await expect(page.locator('#bite-label')).toContainText('Pancakes')
    await page.keyboard.up('a')
    const drop = page.getByRole('button', { name: 'Drop layer' })
    const target = (await page.locator('#stack-track').boundingBox())!
    expect(target.y + target.height).toBeLessThan((await drop.boundingBox())!.y)
    await waitForDrop(page, 1)
    await drop.tap()
    await waitForDrop(page, 2)
    await drop.tap()
    await expect(page.locator('#toast')).toContainText(/Yum|Perfect|Gold plate/)
    await expect(page.locator('#drop-count')).toHaveText('Drop 1 of 2')
  })

  test('lifting the dash finger leaves the movement stick active', async ({ page }) => {
    await page.locator('#start').tap()
    const cdp = await page.context().newCDPSession(page)
    const pad = (await page.locator('#stick').boundingBox())!
    const dash = (await page.locator('#dash').boundingBox())!
    const stickFinger = { id: 1, x: pad.x + 0.89 * pad.width, y: pad.y + 0.5 * pad.height }
    const dashFinger = { id: 2, x: dash.x + 0.5 * dash.width, y: dash.y + 0.5 * dash.height }
    const touch = (type: 'touchStart' | 'touchEnd', ...touchPoints: typeof stickFinger[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', stickFinger)
    await touch('touchStart', stickFinger, dashFinger)
    await touch('touchEnd', dashFinger)
    await expect(page.locator('#dash')).toHaveClass(/wait/)
    await expect(page.locator('#stick div')).not.toHaveCSS('translate', 'none')
    await expect(page.locator('#stack-track')).toBeVisible()
    await touch('touchEnd', stickFinger)
    await expect(page.locator('#stick div')).toHaveCSS('translate', 'none')
  })
})
