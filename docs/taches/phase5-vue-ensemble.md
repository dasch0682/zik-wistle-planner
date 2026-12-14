# Phase 5, tâche 2 : planche « vue d'ensemble »

Fichiers : `src/ui/plate/overviewLayout.ts` (géométrie pure), `src/ui/plate/OverviewPlate.svelte`, `tests/design/overviewLayout.test.ts`. Modifiés : `src/ui/i18n.ts` (6 clés FR/EN), `src/ui/App.svelte` (section ajoutée avant « corps et trous »).

## Choix
- Debout, bec en haut : couché, un whistle de 600 mm tiendrait à 0,5 unité/mm sur téléphone, texte illisible. Échelle 0,85 unité/mm, mêmes axes.
- Cotes : biseau-pied (plan), bouchon-pied (calcul), longueur de fenêtre, longueur du canal d'air, Ø intérieur, Ø extérieur, bouchon à (calcul). Chaque valeur porte sa marque d'origine (P, H, S, C), légende en bas.
- Trous : cercles numérotés, sans cote (détail sur « corps et trous »).
- Tout vient du modèle (`WhistleDimensions`, `plugPosition`, `modelledLength`). Aucun chiffre en dur hors mise en page.

## Manques du modèle (non inventés)
- Longueur du bec et du bouchon : absentes. Le bec est un tronçon pointillé « non modélisé ». Le « total » est donc bouchon-pied, pas la longueur hors tout.
- Largeur et hauteur du canal d'air : absentes (seules hauteur et longueur du canal existent, hauteur non dessinée). Seule la longueur du canal est cotée.
- Les réserves (`caveat`) de fenêtre ne sont pas affichées sur la planche (comme BodyPlate) ; elles le sont dans les champs.

## Vérification
`npm test` (515 passent) et `npm run check` : OK. Capture mobile 400 px en thème clair : lisible, sans chevauchement. Thème sombre : non capturé (l'émulation du thème n'a pas pris en headless) ; la planche n'utilise que `--ink`, `--paper`, `--cut`, comme BodyPlate. Impression : mêmes règles que BodyPlate, non testée.
