# Passation

État au 14/12/2026. À lire en premier dans une nouvelle session, avec `CLAUDE.md`.

## Où en est le projet
- Phases 0, 1, 2 faites. Phase 3 faite et validée le 14/12/2026.
- Branche de travail : `phase-3-tranche` (part de `phase-2-reference`). Phase 3 commitée. Rien n'est poussé ni fusionné dans `main`.
- Moteur : chaîne de l'accord prédit portée (`docs/analyse-java.md` §10, étapes 1 à 15 et 17 à 22). Identique au Java à 1e-12 sur les fixtures. Relu (Opus) : aucun écart de portage.
- Interface : une page (cotes, accord prédit, planche « corps et trous »), français et anglais.
- Java de référence : `reference/WWIDesigner`, commit 786ca5b. Source commons-math3 3.6.1 : `reference/commons-math3-3.6.1-sources/`.
- Node 26.15.0 (`nvm use`). Dernières versions des outils à chaque fois que possible.

## Décisions prises
- B1, C3 : voir `docs/questions.md`. Commons Math : Apache 2.0, mentions dans `NOTICE` et `licenses/`.
- Choix des modèles d'agents : selon la difficulté (Opus pour solveurs, formules, relecture).

## Fichiers à lire
- Conventions : `docs/portage.md`. Formules : `docs/modele.md`. Contrôle Gonzato : `docs/controle-gonzato.md`.

## Questions à poser à l'utilisateur
- Valeurs absentes des plans de Gonzato (paroi, fenêtre, canal, bouchon, beta) : mesures ou valeurs provisoires.
- A2 (air ; provisoire : soufflé), A6 (niveau de souffle ; provisoire : 5 non réglable), A1 (reproduit tel quel pour l'instant ; à trancher avant l'optimisation).

## Reste à faire (issu de la relecture)
- Phase 4 : ajouter des fixtures Java pour les branches non couvertes (sans headspace, biseau hors 0, trou sur un point de perce, deux trous au même endroit, marche de perce, `openEnd` faux, cm / pouces / pieds).
- Phase 4 : `setInstrument` convertit l'instrument de l'appelant en mètres, sur place : ne jamais lui passer un objet partagé.
- Phase 5 : lecteur XML (étape 16). `checkValidity` n'est pas porté : la validation est dans `src/engine/design/design.ts`.
- Phase 6 : livrer `LICENSE`, `NOTICE` et `licenses/` avec `dist`.

## Prochaine étape
Phase 4 (accord, optimisation, calibration), étapes 23 à 33 de `docs/analyse-java.md` §10.
