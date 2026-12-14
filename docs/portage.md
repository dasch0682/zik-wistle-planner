# Conventions de portage

État au 13/12/2026, phase 3. À lire avant de porter une classe.

## Outils
- Node 26 : `source ~/.nvm/nvm.sh && nvm use` avant toute commande npm.
- `npm run check`, `npm test`, `npm run build`. TypeScript 7 (`@typescript/native`) fait la vérification, y compris celle des `.svelte` (`svelte-check --tsgo`). TypeScript 6 (`typescript`) reste requis par `svelte-check`.

## Fichiers
- Moteur : `src/engine/<dossier Java>/<NomDeClasse>.ts` (`math`, `util`, `geometry`, `geometry/calculation`, `note`, `modelling`).
- Test : `tests/<même chemin>/<NomDeClasse>.test.ts`.
- Imports relatifs avec extension `.ts`. Exports nommés, pas d'export par défaut.
- Aucune dépendance dans `src/engine`. Ni DOM ni Node.

## Code
- Reprendre les noms Java des classes, méthodes (camelCase identique) et l'ordre des opérations flottantes.
- Porter seulement ce que la chaîne du whistle utilise. Le code mort n'est pas porté.
- Reproduire le comportement Java, défauts compris. Signaler le défaut en commentaire.
- `lib` du moteur : ES2025. Pas de `enum` ni de propriété de paramètre si une forme plus simple existe.

## En-tête de chaque fichier porté
Reprendre la mention d'auteur du Java telle quelle (en-tête de licence, ou `@author` si le fichier n'en a pas), puis :

```ts
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// <chemin Java à partir de com/wwidesigner>.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
```

Code dérivé de commons-math3 : Apache 2.0. Garder sa mention et mettre à jour `NOTICE`.

## Tests
- Comparer à `fixtures/java/` avec `tests/support/fixtures.ts`. Format des fixtures : `docs/fixtures.md`.
- Ne jamais modifier une fixture ni recopier une valeur calculée par le TypeScript comme référence.
- Tolérance relative par défaut : 1e-12. Si elle ne passe pas, mesurer l'écart, chercher la cause, puis élargir localement avec un commentaire.
- Une classe sans fixture propre est testée à travers la première fixture qui l'exerce ; le dire dans le test.
