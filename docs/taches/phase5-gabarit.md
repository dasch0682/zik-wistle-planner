# Phase 5, tâche 5 : gabarit 1:1 sur A4

Date : 14/12/2026.

## Fichiers
- Nouveaux : `src/ui/plate/templateLayout.ts` (géométrie), `TemplatePlate.svelte`, `tests/design/templateLayout.test.ts`.
- Modifiés : `src/ui/App.svelte` (section « gabarit », bouton « Imprimer le gabarit », règles d'impression), `src/ui/i18n.ts` (17 clés FR/EN `template*`, `printTemplate`).
- `src/engine/` non touché.

## Contenu
- Une page A4 portrait par SVG, `width/height` en mm, `viewBox 0 0 210 297` : 1 unité = 1 mm.
- Le tube (de 6 mm avant la fenêtre à 6 mm après le pied) est coupé en pages de 225 mm de tube. Chevauchement = max(10 mm, plus grand Ø de trou + 4) = 16 mm, zone grisée : tout trou figure entier sur au moins une page. RÉ : 3 pages ; le DO (614 mm) en prend autant ou plus (testé).
- Chaque page : graduation au mm sur les deux bords de la bande (chiffres tous les 10 mm, cotes depuis le biseau), marques de raccord (haut et bas du chevauchement, cote depuis le biseau, origine C, numéro de l'autre page), biseau 0, fenêtre, centre et cercle de chaque trou au diamètre réel (cote P/H/S/C), pied, règle de 100 mm graduée avec « vérifier : 100 mm ».
- Bande = périmètre extérieur π × Ø ext. (C), ligne d'axe des trous. Le Ø ext. est une hypothèse (H) dans le modèle actuel : signalé sur le papier (marque H) et dans un avertissement à l'écran. L'épaisseur du papier n'est pas prise en compte. Si la bande ne tient pas sur la page, message d'erreur (`fits`).
- Fenêtre et trous sont supposés alignés sur l'axe de la bande (hypothèse de mise en page, le modèle ne porte pas d'angle).
- Seules les constantes de mise en page sont en dur ; toutes les cotes viennent du modèle.

## Impression
- `@page template { size: A4 portrait; margin: 0 }`, appliquée aux feuilles (`page: template`). Impression ordinaire : section du gabarit masquée (13 pages, 0 page de gabarit). « Imprimer le gabarit » pose `data-print="template"` sur `<html>` (retiré à `afterprint`) : seuls les SVG sortent.
- Marges de contenu de 10 mm, car beaucoup d'imprimantes ne tiennent pas le bord perdu. À l'écran : aperçu réduit (22 rem), lisible comme plan d'ensemble, pas pour lire les cotes.

## Vérification
- `npm run check` : 0 erreur. `npm test` : passe (582 + les 7 nouveaux tests du gabarit).
- Chromium headless (CDP, `printToPDF`, `preferCSSPageSize`) : PDF de 3 pages, A4 exact (594,96 x 841,92 pt), pas de page blanche. Rastérisé à 254 dpi : la règle fait 1000 px de bord à bord de la ligne, soit 100,0 mm.
- Captures 400 px (mobile) en thème clair et sombre ; pages 1 à 3 du PDF relues à l'oeil.
- Non vérifié : impression réelle sur papier (mesure à la règle physique) ; Firefox (ni PDF ni rendu de `page: template`, support à confirmer dans les versions anciennes) ; Safari ; impression depuis un téléphone ; LibreOffice/lecteurs PDF autres que pdftoppm.
- Limites : le trou 5 (Ø 12, à 406 mm) chevauche le raccord ; il figure entier page 2 et coupé page 3 (même cote, étiquette répétée). Le gabarit ne donne pas la hauteur de fenêtre ni le bec (non modélisés).
