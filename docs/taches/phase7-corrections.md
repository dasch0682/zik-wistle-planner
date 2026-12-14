# Phase 7 : corrections après la relecture

Date : 14/12/2026. Traite B1, C1, C2, C3, C5, M1, M4, M5 de `phase7-relecture.md`. Moteur inchangé.

## B1. Effet de beta
- Vérifié dans `LinearVInstrumentTuner.ts` : `setFingering` calcule la vitesse de jet nominale des notes basse et haute depuis fmin ; `predictedNote` s'en sert pour la fréquence prédite. fmax ne dépend pas de beta.
- Textes `calibrateIntro` (FR, EN) et `docs/modele.md` §5.5 et §9 corrigés.

## C1. Épaisseur du papier
- Nouvelle clé `templatePaperNote`, retirée de `templateOuterAssumed`.
- Affichée : section gabarit (écran), fiche atelier, page 1 du gabarit imprimé (`print-only`, donc pas de doublon à l'écran).

## C2, C3. Confirmation avant perte
- Plan, réinitialisation, tonalité et tempérament passent par `request` puis `apply` (`App.svelte`).
- Confirmation si l'accord modifié, des mesures ou (changement de plan) des cotes modifiées seraient perdus.
- `carryMeasures` (`plans.ts`) : une mesure ne suit qu'une note de même doigté et de même hauteur (moins de 50 cents). Elle ne passe donc jamais à une autre tonalité.
- Un autre plan efface toutes les mesures. La réinitialisation du plan chargé, dans sa tonalité, les garde.
- L'import XML d'un accord suit la même règle (avant : report par rang, quelle que soit la tonalité).

## C5. Confirmation
- Affichée près du contrôle qui la demande (plan, tempérament, tonalité).
- `role="alertdialog"` non modal, avec nom et description. Focus sur « Annuler », Échap annule, le focus revient au contrôle.
- Les sélecteurs montrent ce qui est chargé tant que rien n'est confirmé.

## Mineurs
- M1 : test d'équivalence `badDimensions` / `validateDesign`. `dimIssues.ts` ne signale plus la paroi sans trou.
- M4 : en-tête « Diamètre » au lieu de « Ø ».
- M5 : clé `captioned` pour le deux-points (table des trous, pied de page imprimé).

## Vérifications
- `npm run check` : 0 erreur. `npm test` : 782 passés, 1 ignoré.
- Chromium sans interface, serveur 5173, FR et EN : confirmations (390 px clair et sombre, 1100 px), focus, Échap, sélecteurs, mesures effacées après accord, gabarit 3 pages, fiche 2 pages, pas de débordement horizontal.
- Non vérifié : lecteur d'écran, papier réel, import XML au navigateur.

## Reste
- L'import XML d'un accord et « Ouvrir un projet » (M9) remplacent sans confirmation.
- C4, M2, M3, M6 à M10 non traités.
