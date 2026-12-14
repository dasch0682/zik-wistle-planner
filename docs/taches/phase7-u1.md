# Phase 7, U1 : une seule note par sujet

Date : 14/12/2026. Plan RÉ par défaut, FR et EN (mêmes nombres).

## Occurrences à l'écran

| Phrase | Avant | Après | Où elle reste |
|---|---|---|---|
| « Schéma, pas un gabarit 1:1 » | 5 | 1 | bloc commun au-dessus des planches |
| « Cotes en mm » (notes de planche) | 2 | 1 | même phrase (`diagramNote`) |
| Légende « P plan publié · … » | 6 (5 planches, vignette) | 1 | bloc commun |
| « Interprétation : … longueur 8 » | 4 (champ, 2 planches, vignette) | 1 | sous le champ « Longueur de fenêtre » |
| « Interprétation : … largeur » | 3 (champ, 2 planches) | 1 | sous le champ « Largeur de fenêtre » |
| « Hauteur de fenêtre … non dessiné » | 3 | 1 | bloc commun |
| « Arrêter interrompt … » | 2 | 0 au repos, 1 pendant un calcul | panneau qui calcule |

Autres doublons conditionnels, traités de la même façon :
- « Corrigez d'abord les cotes… » (cotes invalides) et « Somme pondérée des carrés… » (après calcul) : la copie du panneau de calibration est masquée si le panneau d'optimisation l'affiche (CSS `:has`).
- Cotes invalides : la liste d'erreurs répétée sous « corps et trous » est retirée ; elle reste au-dessus du tableau d'accord.

## Impression
- Classe `print-only` (masquée à l'écran seulement) : chaque planche garde « Cotes en mm. Schéma, pas un gabarit 1:1. » dans son paragraphe d'introduction, et sa légende ; les planches « bec » et « fenêtre » gardent les interprétations ; « bec », « fenêtre » et « étapes » gardent la hauteur de fenêtre.
- Gabarit page 1 : légende et note « * Interprétation » imprimées, masquées dans la vignette.
- Le bloc commun ne s'imprime pas.
- La mention est dans le paragraphe existant : en paragraphe séparé, elle repoussait les dessins pleine hauteur (13 pages au lieu de 11).

## Vérification
- Comptage sur le rendu serveur de `App.svelte` (script temporaire), éléments `print-only` exclus.
- Chromium sans interface : captures 400 px claire et sombre et 1100 px (sous le bloc commun) ; PDF ordinaire relu, 11 pages comme avant ; PDF gabarit 3 pages, page 1 relue par son texte. Papier non vérifié.
- Non vus au navigateur : état « calcul en cours » et cotes invalides.
- `npm run check` : 0 erreur. `npm test` : 699 passés, 1 ignoré. Aucun test ajouté (pas de test de composant dans le dépôt).

## Reste (non traité)
- Étiquettes de dessin répétées d'une planche à l'autre (« bec : non modélisé », « face du bouchon ») : elles identifient une partie du dessin. U11 retire des planches.
- Antérieur : à l'impression, les titres des planches « fenêtre » et « étapes » sont sur une page sans leur dessin, et la page des étapes dessinées ne porte pas « pas un gabarit 1:1 » (U12).
- Antérieur : le gabarit ne donne en note que la réserve de longueur, alors que longueur et largeur portent « * ».
- U9 (fenêtre repliée) : les réserves d'interprétation ne sont plus lisibles à l'écran que sous les champs de fenêtre.
