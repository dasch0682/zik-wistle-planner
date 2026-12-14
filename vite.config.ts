import { cpSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

// Ship the license files next to the application (GPL, NOTICE, third-party texts).
function copyLicenses(): Plugin {
  let outDir = 'dist';
  return {
    name: 'copy-licenses',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      cpSync('LICENSE', `${outDir}/LICENSE`);
      cpSync('NOTICE', `${outDir}/NOTICE`);
      cpSync('licenses', `${outDir}/licenses`, { recursive: true });
    },
  };
}

export default defineConfig({
  // Relative asset paths: the static build works from any sub-directory.
  base: './',
  plugins: [svelte(), copyLicenses()],
});
