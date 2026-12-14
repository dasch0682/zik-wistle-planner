# U10 : tableau d'accord allégé

Date : 14/12/2026. D3 : aucun repère d'écart ni seuil.

## Ce qui change
- Par défaut : Note, Doigté, Écart (cents). Écart = note prédite par rapport à la cible ; positif = plus haute (`cents(cible, prédite)`).
- Bouton « Cibles, poids, ajout et suppression (avancé) » : montre Cible, Prédite, Poids, suppression, ajout et leur aide.
- Doigtés : boutons ronds bordés de 1,9 rem, survol et focus clavier visibles, libellé par bouton (inchangé).
- Cible refusée (nulle ou négative) : message au-dessus du tableau, « erreur à corriger » sur le bouton replié, champ encadré.
- Déplié dans une colonne de moins de 34 rem : deux lignes par note, sans défilement horizontal.

## Choix : repli local, pas la section « Avancé »
Ces colonnes appartiennent aux lignes du tableau. Les déplacer créerait une seconde liste de notes, loin des doigtés et des erreurs.
Le repli masque à l'écran seulement : les champs restent montés.

## Impression
CSS d'impression d'`App.svelte` inchangé. La fiche imprime, repli ou non : Note, Doigté, Cible, Prédite, Écart (cents), Poids, puis les aides.
Différences : en-tête « Écart (cents) » et phrase sur le sens du signe.

## Vérifications
- `npm run check` et `npm test` verts. Test ajouté : `tests/ui/tuningTable.test.ts`.
- Chromium sans interface : 390 px replié et déplié sans défilement horizontal, thème sombre, 1280 px, cible refusée, PDF.
- Messages envoyés aux workers d'optimisation et de calibration : accord identique replié et déplié, poids compris.

## À réviser
- Un poids modifié (0 = note ignorée) ne se voit pas quand le tableau est replié.
