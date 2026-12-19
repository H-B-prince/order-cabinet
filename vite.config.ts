import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// base: './' делает все пути относительными, поэтому сборка работает
// и в корне домена, и в подпапке GitHub Pages (/имя-репозитория/).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
