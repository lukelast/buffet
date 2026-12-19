import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  server: { host: '127.0.0.1' },
  plugins: [{
    name: 'notices',
    generateBundle() {
      const packages = ['three', '@fontsource/lilita-one', '@fontsource/titan-one',
        '@fontsource/pacifico', '@fontsource-variable/nunito']
      const source = packages.map(pkg =>
        pkg + '\n\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'),
      ).join('\n\n')
      this.emitFile({ type: 'asset', fileName: 'NOTICES.txt', source })
    },
  }],
  build: {
    rolldownOptions: {
      output: {
        // Keep the engine cacheable across changes to the game.
        codeSplitting: mode === 'portable' ? false : {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-webgl', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
}))
