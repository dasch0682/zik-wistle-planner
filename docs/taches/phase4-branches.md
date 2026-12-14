# Tâche : fixtures des branches non couvertes (phase 4)

Fait le 14/12/2026.

- Critère : `npm run check` et `npm test` passent pour `tests/branches/` ; `git diff --stat fixtures/` ne montre que `branches/` et `index.json`.
- Fichiers : `tools/java-fixtures/src/zik/fixtures/BranchFixtures.java` (appelé par `MakeFixtures.run`), `fixtures/java/branches/`, `tests/branches/*.test.ts`, `tests/support/branches.ts`, `tests/support/inputs.ts` (lecture des XML dérivés), `docs/fixtures.md`.
- Résultat : 9 cas (voir `docs/fixtures.md`), tous identiques au Java à 1e-12 sans modifier le moteur.
