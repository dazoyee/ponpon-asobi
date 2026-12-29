import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages のプロジェクトサイトは /<リポジトリ名>/ の下で配信される。
  base: '/ponpon-asobi/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
      manifest: {
        lang: 'ja',
        name: 'ぽんぽんあそび',
        short_name: 'ぽんぽん',
        description: '2 歳ごろの子どもが、触って遊べる 8 つのミニゲーム。',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#2b2440',
        background_color: '#2b2440',
        categories: ['kids', 'education', 'games'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
