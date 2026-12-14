# Phase 5 : découpage

Date : 14/12/2026. Source du périmètre : `docs/plan.md` (périmètre, schémas). Une tâche = un livrable, un critère, des fichiers. Deux agents en parallèle au plus, sur des fichiers distincts.

| # | Tâche | Agent | Fichiers | Critère | État |
|---|---|---|---|---|---|
| 1 | Lecteur et écrivain XML Instrument + Tuning (étape 16) | porteur | `src/engine/xml/`, `tests/xml/` | Lit les 12 XML de `fixtures/inputs/` ; mêmes objets que `tests/support/inputs.ts` ; aller-retour sans perte, champs ignorés compris (D4) | faite, sondée (Hole.java l. 129-131) ; écriture non relue par WIDesigner |
| 2 | Planche « vue d'ensemble » | schemas | `src/ui/plate/overview*` | Générée du modèle de cotes, capture claire et sombre, téléphone | faite, sombre vérifié |
| 3 | Planches « bec en coupe » et « fenêtre et canal d'air » | schemas | `src/ui/plate/mouth*`, `window*` | Idem | faite, capture sombre vérifiée |
| 4 | Planche « découpes et perçage par étape » | schemas | `src/ui/plate/steps*` | Idem, étapes dans l'ordre de fabrication | faite, capture sombre vérifiée |
| 5 | Gabarit 1:1 sur A4 | schemas | `src/ui/plate/template*` | Repère de 100 mm exact à l'impression | faite, règle 100,0 mm mesurée dans le PDF Chromium ; papier et Firefox non vérifiés |
| 6 | Saisie complète : tonalité, doigtés, accord visé | — | `src/ui/`, `src/engine/design/targetTuning.ts` | Toutes les entrées du périmètre, FR et EN. Dépend de A2, A6 | faite (`phase5-saisie.md`) ; 6 trous fixes |
| 0 | Découpage d'`App.svelte` (tableau d'accord, air) | schemas | `src/ui/TuningTable.svelte`, `AirSettings.svelte` | Même rendu, tests et check verts | faite (`phase5-decoupage.md`), interactions sondées |
| 7a | Façade moteur : optimisation et calibration | porteur | `src/engine/design/{optimize,calibrate,study}.ts` | 12 fixtures via la façade | faite (`phase5-facade-moteur.md`), sondée (WhistleStudyModel l. 404-452) |
| 7 | Optimisation des trous, bornes réglables | schemas | `src/ui/OptimizePanel.svelte`, `optimizeWorker.ts` | Profil de bornes `lowWhistle` (A3 décidé) | faite (`phase5-optimisation.md`), 3 modes vérifiés au navigateur ; questions E1, E4, E5 |
| 8 | Calibration depuis des mesures | schemas | `src/ui/CalibratePanel.svelte`, `calibrateWorker.ts` | Fenêtre, beta, combinée | faite (`phase5-calibration.md`), combinée vérifiée au navigateur ; arrêt et modes seuls non vérifiés ; E6 |
| 9a | Moteur : projet JSON, conversion XML WIDesigner | porteur | `src/engine/design/{project,whistleXml}.ts` | Allers-retours sans perte | faite (`phase5-projet.md`), sondée ; questions E2, E3 |
| 9 | Enregistrer, exporter, importer (JSON, XML WIDesigner) | schemas | `src/ui/ProjectFiles.svelte` | Utilise la tâche 1 | faite (`phase5-fichiers.md`), allers-retours vérifiés au navigateur (sélecteur de fichier simulé) ; E2, E3, E7 |
| 10 | Relecture de la phase | relecteur | — | Aucun écart bloquant | faite (`phase5-relecture.md`) : 0 bloquant ; écarts 1, 2, 4 corrigés ; écart 3 → E8 |

Hors phase 5 : lecteur XML Constraints, CMA-ES, DIRECT (étape 33).
