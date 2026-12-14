# Passation

État au 14/12/2026 (phase 6 faite ; points « Après publication » faits). À lire en premier dans une nouvelle session, avec `CLAUDE.md`.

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
- A2 et A6 : recommandations appliquées (réglables, défauts souffle et 5), sans décision formelle. À confirmer.
- Faut-il porter `FastMath` pour une trajectoire d'optimisation identique au Java ? Aujourd'hui : même optimum, norme finale à 2e-12, nombre d'évaluations à ±17 %.

## Reste à faire (issu de la relecture)
- Fait le 14/12/2026 : fixtures et tests des branches non couvertes (`fixtures/java/branches/`, `tests/branches/`, voir `docs/fixtures.md`).
- `setInstrument` convertit l'instrument de l'appelant en mètres, sur place : ne jamais lui passer un objet partagé.
- Phase 5 : lecteur XML (étape 16) fait. `checkValidity` n'est pas porté : la validation est dans `src/engine/design/design.ts`.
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

## Phase 5 : tâches 1 à 6
Découpage et état : `docs/taches/phase5-plan.md`. Faites : tâche 1 (XML, `docs/taches/phase5-xml.md`), 2 (vue d'ensemble, `phase5-vue-ensemble.md`), 3 (bec et fenêtre, `phase5-bec-fenetre.md`), 4 (étapes, `phase5-etapes.md`), 5 (gabarit 1:1, `phase5-gabarit.md`), 6 (saisie complète, `phase5-saisie.md`). Tests : 603 réussis, 1 ignoré ; `npm run check` sans erreur. Tâches 1 à 5 commitées (417dfbc), tâche 6 commitée sur `phase-3-tranche`.
- Tâche 6 : plans RÉ et DO, tonalité SOL3 à RÉ5, tempérament juste ou égal (accord généré depuis les données WIDesigner, `src/engine/design/targetTuning.ts`), doigtés et cibles éditables, air et niveau de souffle réglables. Nombre de trous fixe (6).
- Serveur de développement : si le port 5173 est pris par une autre session, lancer `dev-alt` (5174).
- Cotes absentes du modèle, dessinées « non modélisées » : longueur du bec et du bouchon, angle du biseau, largeur du canal.
- Gabarit : impression sur papier réel et Firefox non vérifiés. Trou 5 du RÉ coupé au raccord des pages 2 et 3 (entier page 2).
- A3 décidé le 14/12/2026 : profil de bornes `lowWhistle` (voir `docs/questions.md` A3), à utiliser dans l'interface (tâche 7).

## Phase 5 : faite le 14/12/2026, en attente de validation
- Tâches 0 à 10 faites et commitées sur `phase-3-tranche` (rien poussé). État : `docs/taches/phase5-plan.md`.
- Tâche 0 : `App.svelte` découpé (`TuningTable.svelte`, `AirSettings.svelte`).
- 7a, 9a (moteur) : façade `src/engine/design/{study,optimize,calibrate}.ts` ; `project.ts` (JSON v1), `whistleXml.ts`.
- 7, 8, 9 (interface) : `OptimizePanel.svelte`, `CalibratePanel.svelte` (Web Workers, arrêt par `terminate()`), `ProjectFiles.svelte`.
- 10 : relecture `docs/taches/phase5-relecture.md`, aucun écart bloquant ; écarts 1, 2, 4 corrigés.
- Tests : 678 réussis, 1 ignoré ; `npm run check` sans erreur.
- Questions E1 à E8 dans `docs/questions.md`, valeurs provisoires appliquées, à faire valider.
- Non vérifié : Firefox, Safari, impression papier, sélecteur de fichier réel, arrêt en cours de calibration, écriture XML relue par WIDesigner.

## Phase 6 : en cours
- Découpage, niveaux et état : `docs/taches/phase6-plan.md`. Règle d'orchestration : `CLAUDE.md`, section Orchestration.
- E1 à E8 décidées le 14/12/2026 (recommandations retenues, `docs/questions.md`). Tâche 1 (E8) faite.
- Relecture finale faite (`docs/taches/phase6-relecture.md`) : B1 corrigé (pied de page avec lien vers le source). Plus rien ne bloque la publication côté licence.
- Tâches 2, 3, 4 faites et commitées. Suivante : tâche 5 (vérifications hors Chromium).

## Prochaine étape
Phase 6 : tâches 1 à 6 faites. Tâche 7 : branche `phase-3-tranche` poussée le 14/12/2026, première CI verte (run 49322521215, 47 s). Pull request ouverte vers `main` : https://github.com/dasch0682/zik-wistle-planner/pull/1 (Auto-fix actif ; fusion par l'utilisateur). PR fusionnée dans `main` le 14/12/2026 (b2e6ce9, commit de fusion). Tâche 8 faite : application publiée sur GitHub Pages, https://dasch0682.github.io/zik-wistle-planner/ (workflow `.github/workflows/pages.yml`, déploie à chaque push dans `main`). Vérifié en ligne : page chargée sans erreur console, `LICENSE` et `NOTICE` servis, optimisation lancée dans le worker (574 évaluations). Phase 6 terminée ; suite : points « Après publication » de `docs/taches/phase6-plan.md`. `gh` est installé et connecté.

## Après publication : fait le 14/12/2026
- Détail : `docs/taches/apres-publication.md`. Trous triés à l'import XML, `vite.config.ts` indépendant du dossier courant, origine `calibration` (marque M, projet JSON v3), sauvegarde automatique et « Reprendre le dernier projet ».
- Vérifié au navigateur (Chromium, serveur de dev) : reprise après rechargement, marque M après calibration, mobile sombre. Non vérifié : Firefox, Safari, impression.
- Limite du sélecteur « Plan » levée par U8 (projet JSON v4, champ `plan`).
- Livré par pull request depuis la branche `apres-publication`, fusion demandée par l'utilisateur (un push dans `main` republie l'application).

## Phase 7 : lisibilité (en cours, 14/12/2026)
- Plan, tickets U1 à U15, décisions D1 à D5 : `docs/taches/phase7-ux-plan.md`. Branche `ux-lisibilite` (depuis `main` 5172dd9).
- D1 à D5 validées le 14/12/2026 (D3 : seuil d'écart non fixé, ne pas en inventer).
- Faits et commités : U3, U13, U1, U2, U6, U5, U4, U7, U9, U8, U10, U11, U12 (état par ligne dans le plan ; rien poussé). U14 (relecture, corrections) et U16 (parcours de conception, D6) faits. U15 : push, pull request et fusion dans `main` demandés par l'utilisateur le 14/12/2026. Point de départ pour une tonalité éloignée : fait (option 1, règle hors Java, `docs/taches/point-de-depart.md`). Ouverts : « À réviser » du plan, dont l'accord sur les planches qui ne s'impriment plus.
- Commits : aucune identité git configurée ; utiliser `git -c user.name=Claude -c user.email=noreply@anthropic.com`, comme les commits précédents.
- Serveur local : configuration `dev` de `.claude/launch.json` (http://localhost:5173).
