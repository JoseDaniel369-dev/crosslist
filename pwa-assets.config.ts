import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

// Genera favicon, iconos PWA, icono maskable e icono de iOS a partir del logo:
// npm run pwa:assets
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset,
  images: ['public/logo.svg'],
})
