# Phase 6 : découpage

Date : 14/12/2026. Source : `docs/plan.md` (phase 6 : relecture, README, publication ; accord requis avant de publier). Une tâche = un livrable, un critère, des fichiers. Deux agents en parallèle au plus, sur des fichiers distincts. Niveaux et modèles : `CLAUDE.md`, section Orchestration.

| # | Tâche | Niveau | Agent (modèle) | Fichiers | Critère | État |
|---|---|---|---|---|---|---|
| 1 | Réponses E1 à E8 appliquées ; E8 option 2 si retenue : mesures dans le projet JSON v2 (lecture v1 gardée), tableau rempli depuis fmin/fmax d'un accord XML | moyen | porteur (sonnet) puis schemas (sonnet) | `src/engine/design/project.ts`, `src/ui/CalibratePanel.svelte`, `tests/` | Aller-retour JSON v1 et v2 ; import de `Optimized-D-tuning.xml` remplit les mesures | bloquée : réponses E1 à E8 attendues |
| 2 | Remarques de `phase5-relecture.md` : R9, R10 (supprimer l'effet des bornes), R11, R12 (messages moteur traduits), R13, R4 (libellé) | moyen | schemas (sonnet) | `src/ui/OptimizePanel.svelte`, `CalibratePanel.svelte`, `i18n.ts`, `src/engine/design/calibrate.ts` (commentaires) | Check et tests verts ; R10 et R11 vérifiés au navigateur | faite (`phase6-relecture-ui.md`) ; R10, R11 vérifiés au navigateur par la session principale ; R9, R13 par lecture ; R12 par codes `RunError` |
| 3 | `LICENSE`, `NOTICE`, `licenses/` livrés dans `dist` ; licence de chaque dépendance livrée vérifiée | faible | porteur (sonnet, effort bas) | `vite.config.ts`, `licenses/`, `docs/licences.md` | `npm run build` produit les trois ; liste des dépendances et licences | faite (`docs/licences.md`), sondée : seuls svelte, clsx, esm-env (MIT) dans le bundle |
| 4 | README à jour : but, état, usage, limites (valeurs provisoires), crédits WIDesigner, licence ; FR puis EN | faible | porteur (sonnet, effort bas) | `README.md` | Aucun chiffre ni cote inventés ; renvois vers `docs/` | faite, relue |
| 5 | Vérifications hors Chromium : Firefox, impression du gabarit sur papier, sélecteur de fichier réel, arrêt en cours de calibration | faible | session principale ; papier : utilisateur | — | Constat écrit dans `docs/taches/phase6-verifications.md` | faite en partie : Chromium, Firefox headless (rendu, calcul), arrêt de calibration ; papier et sélecteur réel : utilisateur |
| 6 | Relecture finale : licence et mentions d'auteur de chaque fichier porté, données personnelles, chiffres sans source | élevé | relecteur (opus) | — | Aucun écart bloquant | en cours sur les tâches 2 à 5 ; la tâche 1 sera relue à part |
| 7 | Pousser la branche, exécuter la CI, fusionner dans `main` | faible | session principale | — | CI verte | accord de l'utilisateur requis |
| 8 | Publication de l'application statique | faible | session principale | — | Page en ligne | accord de l'utilisateur requis |

## À réviser
- Réponses E1 à E8 non reçues (message du 14/12/2026 : texte `<réponses>` sans contenu). Valeurs provisoires en place.
- Questions anciennes toujours ouvertes (`docs/passation.md`) : valeurs absentes des plans de Gonzato, A2 et A6, portage de `FastMath`.
- R5 (XML mal formé accepté, CR LF), R6 (trous non triés à l'import), R8 (origine « calcul » d'une valeur issue d'une hypothèse) : à trancher en tâche 6.
- Écriture XML non relue par WIDesigner (exige d'exécuter le Java : faisable, phase 2 l'a fait).
- Étape 33 (CMA-ES, DIRECT, XML Constraints) : hors v1.
