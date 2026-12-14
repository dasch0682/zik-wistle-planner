# Licences livrées avec le build

Le build copie `LICENSE`, `NOTICE` et `licenses/` dans `dist/` (plugin `copy-licenses`, `vite.config.ts`).

| Paquet | Version | Licence | Fichier |
|---|---|---|---|
| svelte | 5.61.0 | MIT | `licenses/svelte-LICENSE.txt` |
| clsx (via svelte) | 2.1.1 | MIT | `licenses/clsx-LICENSE.txt` |
| esm-env (via svelte) | 1.2.2 | MIT | `licenses/esm-env-LICENSE.txt` |
| Apache Commons Math 3.6.1 (code réécrit, pas un paquet) | 3.6.1 | Apache 2.0 (+ BSD SciPy) | `licenses/commons-math3-LICENSE.txt` |

Code du projet : GPL 3 ou ultérieure (`LICENSE`). Dérivé de WIDesigner : voir `NOTICE`.

Incertain : la liste svelte/clsx/esm-env vient de la lecture des imports de `svelte/src/internal`, pas d'une analyse du bundle (les paquets sont inlinés, sans marqueur).

Outils de dev non livrés : vite, vitest, typescript, svelte-check, @sveltejs/vite-plugin-svelte, @types/node.
