# Phase 7, U11 : planches selon D4

Date : 14/12/2026.

## À l'écran (étape 3)
- Visibles : planche « découpes et perçage par étape », tableau des cotes, gabarit.
- Repliées au chargement, une par une : vue d'ensemble, bec en coupe, fenêtre et canal d'air, corps et trous.
- Les planches repliées restent montées (bouton `aria-expanded`, classe `folded` limitée à l'écran).
- Notes communes (1:1, légende, hauteur de fenêtre) : inchangées, hors des planches.

## Tableau des cotes (`src/ui/DimensionTable.svelte`)
- Propriétés : `whistle`, `t`. Réutilisable en U12.
- Depuis le biseau : face du bouchon, biseau, trous (position et Ø), pied.
- Autres : Ø int., Ø ext., paroi, longueur et largeur de fenêtre, retrait, longueur et hauteur du canal.
- Marques H/M ; réserves de fenêtre signalées par « * » ; légende à l'impression seulement.
- Absents : hauteur de fenêtre (note commune) et beta, paramètres de calcul.
- Alerte Ø ext. : déplacée de la section gabarit vers le tableau. Elle ne s'affiche plus que si l'origine est « hypothèse » (avant : toujours).

## Doublons restants à l'écran au chargement
Aucune cote n'est dessinée deux fois. Le tableau reprend en chiffres des cotes de la planche des étapes : positions et Ø des trous, biseau-pied, longueur et largeur de fenêtre, face du bouchon, retrait. Les champs de saisie et la vignette du gabarit les portent aussi.

## Impression (inchangée)
- Page : 13 pages, identiques à avant (PDF Chromium, comparaison des pixels à 60 dpi). Saisie et accord, puis vue d'ensemble, bec, fenêtre, corps et trous, étapes (repliées comprises), pied de page.
- Gabarit : 3 pages identiques.
- Non imprimés : le tableau des cotes (`screen-only` dans `App.svelte`, à lever en U12) et l'alerte Ø ext. (elle ne s'imprimait pas avant).

## Vérifications
- `npm run check` et `npm test` verts (768 passés, 1 ignoré). Tests : `tests/ui/dimensionTable.test.ts`, `appSteps.test.ts`.
- Chromium sans interface, en français : 390 px clair et sombre, planches dépliées, 1100 px. Pas de débordement.
- Non vérifié : anglais au navigateur, cotes invalides, papier.

## À réviser
- U12 : les planches repliées restent avant la planche des étapes dans le source (ordre d'impression conservé) et passent après à l'écran par CSS `order`. L'ordre de tabulation ne suit donc pas l'affichage. Remettre le source dans l'ordre de l'écran avec la nouvelle impression.
