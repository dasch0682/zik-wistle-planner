# Phase 5, tâche 4 : planche « découpes et perçage par étape »

Date : 14/12/2026.

## Fichiers
- Nouveaux : `src/ui/plate/stepsLayout.ts` (géométrie), `StepsPlate.svelte`, `tests/design/stepsLayout.test.ts`.
- Modifiés : `src/ui/App.svelte` (planche après « corps et trous »), `src/ui/i18n.ts` (10 clés FR/EN : `steps*`, `step*`, `plugBodyNotModelled`).
- `src/engine/` non touché.

## Contenu
Quatre schémas cotés dans un seul SVG, dans l'ordre de fabrication, toutes cotes depuis le biseau (0).
1. Couper le tube : biseau-pied (`length`, P). Extrémité amont et bec : « non modélisés ».
2. Découper la fenêtre : longueur et largeur (P, lecture signalée ailleurs), vue agrandie.
3. Placer le bouchon : face à `plugPosition` (C), retrait (H) en texte, longueur du bouchon « non modélisée » (corps tireté).
4. Percer les trous : une ligne de cote par trou depuis le biseau (position P, Ø P), dans l'ordre du tube.

Échelle de chaque schéma calculée (étapes 1 et 4 : tube entier ; 2 et 3 : agrandi, plafonné à 4,5 unités/mm). Seules les constantes de mise en page sont en dur.

## Choix justifié
Ordre des trous : du biseau vers le pied, car c'est l'ordre des cotes mesurées depuis le biseau. Le modèle ne fixe aucun ordre de perçage ; la note sous la planche le dit. Aucun outil, foret, vitesse, colle ni chauffage.

## Absent du modèle, signalé
Extrémité amont du tube, longueur du bec et du bouchon. Hauteur de fenêtre : paramètre de calcul, note sous la planche.

## Vérification
`npm run check` sans erreur ; tests de géométrie (empilement, échelle, ordre, bornes) ; captures Firefox 400 px, clair et sombre, lisibles. Non testé : impression.
Limite : la vue 3 dessine le bouchon en vue de dessus avec une longueur schématique non cotée.
