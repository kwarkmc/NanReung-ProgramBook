import { defineConfig } from 'vite'
import { text } from './src/text.js'
export default defineConfig({ base: './', plugins: [text()] })
