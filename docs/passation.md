# Passation

État au 14/12/2026 (fin de phase 4). À lire en premier dans une nouvelle session, avec `CLAUDE.md`.

## Où en est le projet
- Phases 0, 1, 2 faites. Phase 3 faite et validée le 14/12/2026. Phase 4 faite et validée le 14/12/2026, commitée.
- Branche de travail : `phase-3-tranche` (part de `phase-2-reference`). Phase 3 commitée. Rien n'est poussé ni fusionné dans `main`.
- Moteur : accord prédit, optimisation des trous et calibration portés (`docs/analyse-java.md` §10, étapes 1 à 15 et 17 à 32). Relu (Opus) : aucun écart de portage bloquant.
- Interface : une page (cotes, accord prédit, planche « corps et trous »), français et anglais.
- Java de référence : `reference/WWIDesigner`, commit 786ca5b. Source commons-math3 3.6.1 : `reference/commons-math3-3.6.1-sources/`.
- Node 26.15.0 (`nvm use`). Dernières versions des outils à chaque fois que possible.

## Décisions prises
- B1, C3 : voir `docs/questions.md`. Commons Math : Apache 2.0, mentions dans `NOTICE` et `licenses/`.
- Choix des modèles d'agents : selon la difficulté (Opus pour solveurs, formules, relecture).
- A1 (14/12/2026) : corrigé. Chaque écart garde le poids de son doigté. Seul écart voulu avec le Java.
- Phase 4, appliqué sans décision formelle (recommandations de `docs/questions.md`) : A4 BOBYQA porté ; A5 DIRECT et CMA-ES reportés (erreur claire si demandés) ; A7 trois optimiseurs de trous + trois calibrateurs.

## Fichiers à lire
- Conventions : `docs/portage.md`. Formules : `docs/modele.md`. Contrôle Gonzato : `docs/controle-gonzato.md`.

## Questions à poser à l'utilisateur
- Valeurs absentes des plans de Gonzato (paroi, fenêtre, canal, bouchon, beta) : mesures ou valeurs provisoires.
- A2 (air ; provisoire : soufflé), A6 (niveau de souffle ; provisoire : 5 non réglable).
- A3 (bornes d'un low whistle) : bornes Java dans `src/engine/optimization/whistleDefaults.ts`, à revoir avant l'interface.
- Faut-il porter `FastMath` pour une trajectoire d'optimisation identique au Java ? Aujourd'hui : même optimum, norme finale à 2e-12, nombre d'évaluations à ±17 %.

## Reste à faire (issu de la relecture)
- Fait le 14/12/2026 : fixtures et tests des branches non couvertes (`fixtures/java/branches/`, `tests/branches/`, voir `docs/fixtures.md`).
- `setInstrument` convertit l'instrument de l'appelant en mètres, sur place : ne jamais lui passer un objet partagé.
- Phase 5 : lecteur XML (étape 16). `checkValidity` n'est pas porté : la validation est dans `src/engine/design/design.ts`.
- Phase 6 : livrer `LICENSE`, `NOTICE` et `licenses/` avec `dist`.

## Phase 4 : ce qui a été fait
Étapes 23 à 32 de `docs/analyse-java.md` §10. Détail par tâche : `docs/taches/phase4-*.md`. Relecture : `docs/taches/phase4-relecture.md`.
- Évaluateurs fmin, fmax, fminmax : identiques au Java (1e-8 cents).
- Contraintes, fonctions objectif des trous, ajustement de perce : 1e-12 sur les points d'évaluation.
- BOBYQA (commons-math3) : identique au bit près sur 13 cas (`fixtures/java/math/bobyqa.json`).
- `ObjectiveFunctionOptimizer` (Brent, BOBYQA), calibration fenêtre, beta, combinée. Optimisations : même optimum que le Java, tolérances élargies et mesurées (`tests/optimization/ObjectiveFunctionOptimizer.test.ts`). `WhistleOptimizationTest` repris, sauf `roughCutTest` (DIRECT).
- Fixtures des branches non couvertes : 9 cas, 1e-12 (`fixtures/java/branches/`).
- Étape 33 (CMA-ES, DIRECT, lecteur XML des contraintes) : non faite.
- Tests : 511 réussis, 1 ignoré (DIRECT), environ 40 s.

## Prochaine étape
Phase 5 (interface et planches).
