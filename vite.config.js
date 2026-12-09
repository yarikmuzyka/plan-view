import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// GitHub Pages serves the site under /plan-view/
export default defineConfig({
  base: process.env.BASE_PATH || '/plan-view/',
  plugins: [preact()],
});
