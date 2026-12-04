import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { us } from './src/site/us';
import { india } from './src/site/india';
import type { SiteConfig } from './src/site/types';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Fills %SITE_*% placeholders in index.html and emits robots.txt + sitemap.xml
// for whichever edition this build is. Edition data lives in src/site/{us,india}.ts.
function siteEdition(site: SiteConfig): Plugin {
  const vars: Record<string, string> = {
    NAME: site.name,
    TITLE: site.meta.title,
    DESCRIPTION: site.meta.description,
    URL: site.url,
    LOCALE: site.locale,
    // Shown only without JavaScript. Keep the numbers in step with the landing page Field Notes.
    NOSCRIPT:
      site.home.layout === 'full'
        ? `${site.name}: 26 schools reached, 720 workshop attendees (2025-2026). Turn on JavaScript to use the site.`
        : `${site.name}: turn on JavaScript to use the site.`,
  };
  const pages = [...site.nav.map((l) => l.path), '/feedback'];
  return {
    name: 'dfm-site-edition',
    // order: pre, so placeholders are filled before Vite parses href/src URLs.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/%SITE_([A-Z]+)%/g, (match, key: string) => (key in vars ? escapeHtml(vars[key]) : match)),
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nDisallow: /notebook\nDisallow: /society/moderate\n\nSitemap: ${site.url}/sitemap.xml\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          pages.map((p) => `  <url><loc>${site.url}${p === '/' ? '/' : p}</loc></url>`).join('\n') +
          '\n</urlset>\n',
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // VITE_SITE=india builds the India edition; anything else builds US.
  const site = loadEnv(mode, process.cwd()).VITE_SITE === 'india' ? india : us;
  return {
    plugins: [react(), siteEdition(site)],
    assetsInclude: ['**/*.JPG', '**/*.JPEG', '**/*.PNG', '**/*.WEBP', '**/*.AVIF'],
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
    build: {
      rollupOptions: {
        output: {
          // Split the big third-party libraries out of the app chunk so they
          // cache across deploys instead of being re-downloaded on every change.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
            supabase: ['@supabase/supabase-js'],
          },
        },
      },
    },
  };
});
