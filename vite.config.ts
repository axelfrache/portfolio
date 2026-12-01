import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Production address of the site: canonical URL, social previews, sitemap, robots.txt. */
const SITE_URL = 'https://axelfrache.com'

/**
 * SEO files built from SITE_URL: replaces %SITE_URL% in index.html and emits
 * robots.txt and sitemap.xml (lastmod = build date).
 */
function seo(): Plugin {
  return {
    name: 'seo',
    transformIndexHtml: html => html.replaceAll('%SITE_URL%', SITE_URL),
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE_URL}/</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seo()],
})
