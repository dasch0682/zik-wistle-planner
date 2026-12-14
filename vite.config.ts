import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

// Ship the license files next to the application (GPL, NOTICE, third-party texts).
function copyLicenses(): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'copy-licenses',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    closeBundle() {
      cpSync(resolve(root, 'LICENSE'), resolve(outDir, 'LICENSE'));
      cpSync(resolve(root, 'NOTICE'), resolve(outDir, 'NOTICE'));
      cpSync(resolve(root, 'licenses'), resolve(outDir, 'licenses'), { recursive: true });
    },
  };
}

export default defineConfig({
  // Relative asset paths: the static build works from any sub-directory.
  base: './',
  plugins: [svelte(), copyLicenses()],
});
