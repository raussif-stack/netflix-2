import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

function offlineShell(): Plugin {
  return {
    name: 'netflix2-offline-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const publicDir = fileURLToPath(new URL('./public', import.meta.url))
      const media: string[] = []
      function scan(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name)
          if (entry.isDirectory()) scan(full)
          else if (/\.(webp|svg|png)$/i.test(entry.name) && (!/\.png$/i.test(entry.name) || full.includes('icons'))) {
            media.push('/' + path.relative(publicDir, full).replaceAll('\\', '/'))
          }
        }
      }
      scan(publicDir)
      const template = fs.readFileSync(new URL('./scripts/service-worker-template.js', import.meta.url), 'utf8')
      const urls = [...new Set(['/index.html', '/manifest.webmanifest', ...Object.keys(bundle).filter(x => /\.(js|css)$/.test(x)).map(x => '/' + x), ...media])]
      const hash = createHash('sha256').update(template).update(JSON.stringify(urls))
      for (const url of media) hash.update(fs.readFileSync(path.join(publicDir, url.slice(1))))
      const version = hash.digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'service-worker.js', source: template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(urls)) })
    },
  }
}
export default defineConfig(({ mode }) => ({
  build: { outDir: mode === 'e2e' ? '.e2e-dist' : 'dist' },
  cacheDir: ".vite-cache/" + process.pid,
  plugins: [react(), offlineShell()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
