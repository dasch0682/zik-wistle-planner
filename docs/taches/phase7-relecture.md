# Phase 7, U14 : relecture finale (interface)

Date : 14/12/2026. Agent `relecteur` (opus), rapport recopié par la session principale. Diff : `main...ux-lisibilite`. `npm run check` 0 erreur ; `npm test` 774 réussis, 1 ignoré.

## Bloquant
- B1. `calibrateIntro` (FR, EN) dit que beta ne change que la fréquence minimale jouable. Faux : `LinearVInstrumentTuner` (l. 170-204, 235-280) calcule la vitesse nominale depuis fmin, donc l'accord prédit dépend de beta (plan RÉ : RÉ4 à 293,09 / 292,31 / 291,53 Hz pour beta 0,3 / 0,4 / 0,5). Nuancer aussi `docs/modele.md` l. 166.

## À corriger
- C1. « L'épaisseur du papier n'est pas prise en compte » ne s'affiche plus que si le Ø ext. est une hypothèse ; elle vaut toujours.
- C2. Changement de plan : les fmin/fmax mesurés passent d'un plan à l'autre sans confirmation.
- C3. Tonalité ou tempérament : un accord modifié est remplacé sans confirmation (déjà sur `main`).
- C4. Les quatre planches repliées et le tableau d'accord ne s'impriment plus. À faire valider par l'utilisateur.
- C5. Confirmation du plan (`App.svelte`, `role="alertdialog"`) : focus non déplacé ; le sélecteur montre le plan en attente.

## Mineur
- M1. `dimIssues.ts` signale `wallThickness` sans trou, pas `validateDesign`. Ajouter un test d'équivalence.
- M2. Gabarit imprimé sans crédit (déjà sur `main`).
- M3. Titres : h2 frères sous l'étape 3 ; `<summary><h2>`.
- M4. En-tête « Ø » seul (`DimensionTable.svelte`).
- M5. `HoleTable.svelte` : « : » à la française en anglais.
- M6. `filesIntro` (JSON) affiché dans le bloc XML.
- M7. « un tube PVC d'exemple » : source du chiffre perdue (SamplePVC, RÉ aigu).
- M8. Changer de plan remet la tonalité et les bornes sans le dire.
- M9. « Ouvrir un projet » remplace tout sans confirmation (déjà sur `main`).
- M10. Ø ext. importé d'un XML : pas d'alerte (cohérent).

## Conforme
Moteur (seul `project.ts`), anciens projets JSON, licence et crédits, rien de repris de Gonzato, FR et EN complets, saisie, sauvegarde, XML, optimisation, calibration, gabarit 1:1, aucune donnée personnelle.
