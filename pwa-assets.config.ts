import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// logo.svg は背景色まで描いてあるため、プリセットが付ける余白をなくす。
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0 },
    apple: { ...minimal2023Preset.apple, padding: 0 },
  },
  images: ['public/logo.svg'],
});
