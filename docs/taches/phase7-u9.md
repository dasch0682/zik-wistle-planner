# U9 : mesure du tube en tête, fenêtre et bec repliés, trous en tableau

Date : 14/12/2026.

## Ce qui change
- Étape 1 : après le choix du plan, bloc encadré « Mesurez votre tube » (Ø intérieur, Ø extérieur), puis paroi et longueur, puis « Fenêtre et bec » replié (7 cotes, Beta compris), puis les trous.
- Trous : `HoleTable.svelte`, une ligne par trou (n°, position, Ø). Marques H/M en abrégé, avec légende sous le tableau ; réserves en toutes lettres sous le tableau.
- Repli fermé : il affiche « erreur à corriger » (couleur d'alerte), le nombre d'hypothèses et le nombre d'interprétations. Les valeurs M ne sont pas comptées.
- Erreurs de cotes à l'étape 1, chacune une seule fois, sous le groupe fautif ; le champ fautif est encadré (`aria-invalid`). Les erreurs d'accord (doigtés, fréquence cible, air) restent à l'étape 2.

## Choix
- Le plan reste avant le bloc de mesure : le choisir réinitialise les cotes.
- Repli par bouton et CSS écran, pas `<details>` : la fiche imprimée garde les 7 cotes même repli fermé.
- `src/ui/dimIssues.ts` (nouveau, hors liste) : rattache une erreur à un groupe. Il reprend les conditions de `validateDesign` ; à garder en phase avec lui. `src/engine/` inchangé.
- Saisie (`enterValue`, partagée) et sauvegarde automatique inchangées.

## Vérifications
- `npm run check` et `npm test`. Tests : `tests/ui/appSteps.test.ts`, `tests/ui/dimIssues.test.ts`.
- Chromium sans interface, 390 px, français : repli fermé et ouvert, clair et sombre, erreurs (repliée et trou), marques H/M et réserve dans le tableau, pas de défilement horizontal, fiche imprimée (page 1).
- Non vérifié : anglais à l'écran, grand écran, lecteur d'écran réel, papier, Firefox.
