import { copyFileSync, createReadStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { lookup } from 'mrmime'
import { defineConfig, type Plugin, type UserConfig } from 'vite'
import { renderPage, sitemap } from './src/app/render.tsx'
import { resources } from './src/shared/assets/resources.ts'
import { readConfig } from './src/shared/data/content.ts'
import { loadPages } from './src/shared/data/pages.ts'

const project = import.meta.dirname
const port = Number(process.env.PORT || 4321)

function loadBlog(root: string) {
  const config = readConfig(root)
  const { pages, directoriesByRoute } = loadPages(root, config)
  const files = resources(project, pages, directoriesByRoute)
  return { config, pages, files }
}

function blogPlugin(root: string, base: URL): Plugin {
  return {
    name: 'markdown-blog',
    enforce: 'post',
    configureServer(server) {
      let blog = loadBlog(root)
      const configPath = join(root, 'blog.config.yaml')
      const postsPath = join(root, 'posts')
      let timer: NodeJS.Timeout
      server.watcher.on('all', (_, file) => {
        if (file !== configPath && !file.startsWith(postsPath + '/')) return
        clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            blog = loadBlog(root)
            server.ws.send({ type: 'full-reload' })
          } catch (error) {
            server.config.logger.error(String(error))
          }
        }, 100)
      })
      server.middlewares.use(async (req, res, next) => {
        try {
          const url = new URL(req.url!, base)
          const path = decodeURIComponent(url.pathname).normalize('NFC')
          const file = blog.files.get(path)
          if (file) {
            res.setHeader('Content-Type', lookup(file) ?? 'application/octet-stream')
            res.setHeader('Cache-Control', 'no-store')
            createReadStream(file).on('error', next).pipe(res)
            return
          }
          const local = new URL(server.resolvedUrls?.local[0] ?? base)
          if (path === '/sitemap.xml') {
            res.setHeader('Content-Type', 'application/xml')
            return res.end(sitemap(blog.pages.keys(), local))
          }
          const route = path.replace(/\/index\.html$/, '/')
          if (!route.endsWith('/') && blog.pages.has(route + '/')) {
            res.writeHead(301, { Location: url.pathname + '/' + url.search })
            return res.end()
          }
          const page = blog.pages.get(route)
          if (!page) return next()
          const template = readFileSync(join(project, 'index.html'), 'utf8')
          const html = await server.transformIndexHtml(route, template)
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(renderPage(html, blog.config, local, page))
        } catch (error) {
          next(error)
        }
      })
    },
    writeBundle({ dir }) {
      // Vite가 완성한 진입점의 해시 파일명과 배포 경로를 모든 HTML에 적용한다.
      const out = resolve(dir!)
      const template = readFileSync(join(out, 'index.html'), 'utf8')
      const { config, pages, files } = loadBlog(root)
      for (const [route, page] of pages) {
        const dest = join(out, route)
        mkdirSync(dest, { recursive: true })
        writeFileSync(join(dest, 'index.html'), renderPage(template, config, base, page))
      }
      for (const [route, file] of files) {
        const dest = join(out, route)
        mkdirSync(dirname(dest), { recursive: true })
        copyFileSync(file, dest)
      }
      writeFileSync(join(out, 'sitemap.xml'), sitemap(pages.keys(), base))
    },
  }
}

export function blogConfig(root: string, siteUrl?: string): UserConfig {
  const base = new URL(siteUrl || readConfig(root).site.url || `http://localhost:${port}/`)
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  return {
    root: project,
    base: base.pathname,
    appType: 'mpa',
    plugins: [react(), blogPlugin(root, base)],
    optimizeDeps: { entries: ['index.html'] },
    server: {
      port,
      watch: { ignored: ['**/.local/**'] },
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/.local/**'],
      },
    },
    build: { outDir: join(root, 'dist'), emptyOutDir: true },
  }
}

export default defineConfig(({ command, isPreview }) =>
  blogConfig(project, command === 'serve' && !isPreview ? `http://localhost:${port}/` : process.env.SITE_URL)
)
