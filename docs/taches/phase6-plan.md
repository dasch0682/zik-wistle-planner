# Phase 6 : découpage

Date : 14/12/2026. Source : `docs/plan.md` (phase 6 : relecture, README, publication ; accord requis avant de publier). Une tâche = un livrable, un critère, des fichiers. Deux agents en parallèle au plus, sur des fichiers distincts. Niveaux et modèles : `CLAUDE.md`, section Orchestration.

| # | Tâche | Niveau | Agent (modèle) | Fichiers | Critère | État |
|---|---|---|---|---|---|---|
| 1 | Réponses E1 à E8 appliquées ; E8 option 2 si retenue : mesures dans le projet JSON v2 (lecture v1 gardée), tableau rempli depuis fmin/fmax d'un accord XML | moyen | porteur (sonnet) puis schemas (sonnet) | `src/engine/design/project.ts`, `src/ui/CalibratePanel.svelte`, `tests/` | Aller-retour JSON v1 et v2 ; import de `Optimized-D-tuning.xml` remplit les mesures | faite (`phase6-mesures.md`) ; 688 tests ; enregistrement v2 avec mesure vérifié au navigateur ; relu (0 bloquant), corrections vérifiées au navigateur (mesures gardées au changement de tempérament, Appliquer reste actif après une mesure, import XML remplit le tableau) |
| 2 | Remarques de `phase5-relecture.md` : R9, R10 (supprimer l'effet des bornes), R11, R12 (messages moteur traduits), R13, R4 (libellé) | moyen | schemas (sonnet) | `src/ui/OptimizePanel.svelte`, `CalibratePanel.svelte`, `i18n.ts`, `src/engine/design/calibrate.ts` (commentaires) | Check et tests verts ; R10 et R11 vérifiés au navigateur | faite (`phase6-relecture-ui.md`) ; R10, R11 vérifiés au navigateur par la session principale ; R9, R13 par lecture ; R12 par codes `RunError` |
| 3 | `LICENSE`, `NOTICE`, `licenses/` livrés dans `dist` ; licence de chaque dépendance livrée vérifiée | faible | porteur (sonnet, effort bas) | `vite.config.ts`, `licenses/`, `docs/licences.md` | `npm run build` produit les trois ; liste des dépendances et licences | faite (`docs/licences.md`), sondée : seuls svelte, clsx, esm-env (MIT) dans le bundle |
| 4 | README à jour : but, état, usage, limites (valeurs provisoires), crédits WIDesigner, licence ; FR puis EN | faible | porteur (sonnet, effort bas) | `README.md` | Aucun chiffre ni cote inventés ; renvois vers `docs/` | faite, relue |
| 5 | Vérifications hors Chromium : Firefox, impression du gabarit sur papier, sélecteur de fichier réel, arrêt en cours de calibration | faible | session principale ; papier : utilisateur | — | Constat écrit dans `docs/taches/phase6-verifications.md` | faite en partie : Chromium, Firefox headless (rendu, calcul), arrêt de calibration ; papier et sélecteur réel : utilisateur |
| 6 | Relecture finale : licence et mentions d'auteur de chaque fichier porté, données personnelles, chiffres sans source | élevé | relecteur (opus) | — | Aucun écart bloquant | faite (`phase6-relecture.md`) : 0 bloquant pour la fusion ; B1 bloque la publication ; 2 écarts corrigés ; tâche 1 à relire à part |
| 7 | Pousser la branche, exécuter la CI, fusionner dans `main` | faible | session principale | — | CI verte | poussée, CI verte (run 49322521215) ; fusion dans `main` à faire |
| 8 | Publication de l'application statique | faible | session principale | — | Page en ligne | préparée : `.github/workflows/pages.yml` (GitHub Pages, sur push dans `main`, check, tests, build) ; build local vérifié (`dist` avec `LICENSE`, `NOTICE`, `licenses/`, chemins relatifs). Reste : pousser, fusionner la PR, activer Pages (source GitHub Actions), accord de l'utilisateur requis |

## À réviser
- E1 à E8, A2, A6, FastMath, valeurs supposées : décidés le 14/12/2026 (`docs/questions.md`).
- B1 (`phase6-relecture.md`) : fait le 14/12/2026 avec l'accord de l'utilisateur. Pied de page FR/EN (licence, lien vers le dépôt, `LICENSE`, WIDesigner) ; URL du dépôt dans `NOTICE`. Vérifié sur le build.
- Après publication : R6 (trier les trous à l'import, fidèle au Java), R6 de la phase 6 (`vite.config.ts`, chemin absolu), E6 et E7 option 2.
- Import d'un accord XML : une note sans mesure dans le fichier garde l'ancienne mesure de même indice (règle de la tâche 1). À revoir si cela surprend.
- Pas de test automatique pour la reprise des mesures par indice ni pour la clé de péremption de l'optimisation.
- Le relecteur n'a pas d'outil d'écriture : la session principale recopie son rapport.
- R5 (XML mal formé accepté, CR LF), R6 (trous non triés à l'import), R8 (origine « calcul » d'une valeur issue d'une hypothèse) : à trancher en tâche 6.
- Écriture XML non relue par WIDesigner (exige d'exécuter le Java : faisable, phase 2 l'a fait).
- Étape 33 (CMA-ES, DIRECT, XML Constraints) : hors v1.
