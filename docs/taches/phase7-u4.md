# Phase 7, U4 : marques d'origine (D5)

Affichage seulement. `src/engine/` inchangé : le modèle garde les cinq origines.

## Fait
- `src/ui/marks.ts` (nouveau) : `withMark`, `originLegend`, `allDims`. Seules H (A en anglais) et M sont marquées.
- `i18n.ts` : noms et marques réduits à `hypothese` et `calibration`. Retiré aussi les phrases qui annonçaient les origines « calcul » et « saisie » (optimisation appliquée, import XML).
- `DimField.svelte` : étiquette seulement pour hypothèse et calibration.
- Planches et gabarit : plus de P, S, C ; les repères de raccord n'ont plus de marque.
- Légende : ne liste que les marques présentes sur la planche ; absente s'il n'y en a aucune. À l'écran, une seule légende, calculée sur toutes les cotes.
- Chaque planche déclare les cotes qu'elle marque (liste dans son script). `tests/ui/plateMarks.test.ts` vérifie que cette liste suit le dessin (M), planche par planche.

## Sources Gonzato
Toujours citées : sous-titre de l'en-tête (écran et fiche atelier) et liste « Plan » (« Gonzato, p. 14 » et « p. 15 », écran). Le gabarit imprimé seul ne les cite pas (il n'imprime pas l'en-tête ; avant U4 il ne portait que « P plan publié », sans auteur).

## Vérifié
- `npm run check` et `npm test`.
- Chromium sans interface, plan RÉ, français : bureau clair, mobile 420 px sombre, PDF de la fiche et du gabarit (règle de 100 mm inchangée).
- Non vérifié : marque M à l'écran (tests seulement), anglais à l'écran, papier réel, Firefox.
