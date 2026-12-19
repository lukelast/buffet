import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// A second output for double-click play. No server, runtime fetches or CDN.
const { output } = await build({
  mode: 'portable',
  build: {
    write: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    modulePreload: false,
    cssCodeSplit: false,
  },
})
const scripts = output.filter(file => file.type === 'chunk')
const css = output.filter(file => file.fileName.endsWith('.css'))
const notices = output.find(file => file.fileName === 'NOTICES.txt')
const index = output.find(file => file.fileName === 'index.html')
const icons = output.filter(file => file.fileName.endsWith('.png'))
if (scripts.length !== 1 || css.length !== 1 || !notices || !index || output.length !== 4 + icons.length) {
  throw Error('The portable build has unexpected dependencies. Check the Vite output.')
}
const inline = icons.reduce((page, icon) => page.replaceAll('/' + icon.fileName,
  'data:image/png;base64,' + Buffer.from(icon.source).toString('base64')), index.source)
const html = inline
  .replace(/<script type="module"[^>]*><\/script>/, () =>
    '<script type="module">' + scripts[0].code.replaceAll('</script', '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css[0].source + '</style>')
  .replace('</html>', () => '<!--\n' + notices.source.replaceAll('--', '—') + '\n-->\n</html>')
if (/<(script|link|img)[^>]+(?:src|href)="(?!data:)/i.test(html)) throw Error('Missed an external asset')
await mkdir('play', { recursive: true })
await writeFile('play/Buffet Bandit.html', html)
console.log('Ready to play offline in play/Buffet Bandit.html')
