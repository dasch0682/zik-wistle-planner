# Phase 7, U12 : fiche atelier

Date : 14/12/2026.

## Ce qui s'imprime
- « Imprimer la fiche atelier » et Ctrl+P : `src/ui/WorkshopSheet.svelte` (masqué à l'écran), 2 pages A4.
  - Page 1 : titre, plan et page de Gonzato (ou « cotes modifiées depuis », ou « sans plan publié »), alerte d'écart de Ø ext. si présente, tableau des cotes (alerte Ø ext. à mesurer, légende H/M, réserves « * »).
  - Page 2 : planche des étapes, mention « pas un gabarit 1:1 », ordre des trous, hauteur de fenêtre, légende, mention GPL et WIDesigner, adresse du code source.
  - Cotes invalides : titre, plan et liste des erreurs seulement.
- « Imprimer le gabarit » : gabarit seul, 3 pages, composant inchangé.
- Tout le reste de la page est exclu (`header`, `main`, « Avancé »).
- Après une impression du gabarit sans `afterprint`, le bouton de la fiche efface l'attribut. Ctrl+P resterait alors sur le gabarit.

## Ordre de tabulation
Les quatre planches repliées sont placées après le gabarit dans le source. Le CSS `order` est retiré.

## Nettoyage
`App.svelte` : classes `screen-only` et `print-only` devenues inutiles retirées. Les mentions `print-only` des quatre planches repliées (`plate/*.svelte`) ne servent plus ; non touchées.

## Vérifications
- `npm run check` et `npm test` verts (774 passés, 1 ignoré). Tests : `tests/ui/workshopSheet.test.ts`, `appSteps.test.ts`.
- Chromium sans interface, serveur 5173, FR et EN, plans RÉ et DO : fiche 2 pages, Ctrl+P identique (texte), gabarit 3 pages, règle mesurée à 100,2 mm trait compris.
- Non vérifié : papier réel, Firefox, Safari, format Letter, cotes invalides au navigateur.
