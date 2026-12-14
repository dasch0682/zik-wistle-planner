# Phase 7, U13 : gabarit allégé

Date : 14/12/2026.

## Constat sur les repères
Avant : chaque zone de chevauchement portait deux lignes de raccord (haut et bas de la zone grisée), chacune avec la même mention « raccord page N ». Page 1 : 2 lignes ; page 2 : 4 lignes ; page 3 : 2 lignes.

## Fait
- Un repère par raccord, au milieu du chevauchement (`floor(chevauchement / 2)`, donc sur une graduation entière). Même cote sur les deux pages (RÉ : 203 et 412). Champ `edge` de `JoinMark` supprimé.
- En-tête complet (titre, consignes, légende, largeur de bande et sa ligne de cote, alerte « bande trop large ») en page 1 seulement.
- Pages suivantes : « 100 % · vérifier : 100 mm · Page n sur 3 », composé avec `templateCheck` et `templatePage`.
- Écran : seule la page 1 est affichée (`@media screen`). Impression : toutes les pages.
- Géométrie et échelle inchangées.
- Tests : un repère par raccord ; numérotation des pages.

## Vérification
- `npm run check` : 0 erreur. `npm test` : 699 passés, 1 ignoré.
- Chromium sans interface : PDF de 3 pages A4 relues ; règle mesurée à 254 dpi (voir résumé). Captures 400 px claire et sombre : une seule vignette.
- Non vérifié : impression sur papier.

## Reste (non traité)
- Le libellé exact « 100 % · règle 100 mm · page n/3 » demanderait une nouvelle clé FR/EN dans `i18n.ts`.
- Antérieur à U13 : le chiffre de graduation « 420 » est rogné en bas de la page 2.
