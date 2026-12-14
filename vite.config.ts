import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths: the static build works from any sub-directory.
  base: './',
  plugins: [svelte()],
});
