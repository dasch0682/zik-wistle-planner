# Phase 5, tâche 3 : planches « bec en coupe » et « fenêtre et canal d'air »

Date : 14/12/2026. Écrit par la session principale d'après le rapport de l'agent `schemas` (il n'a pas écrit ce fichier).

## Fichiers
- Nouveaux : `src/ui/plate/mouthLayout.ts`, `MouthPlate.svelte` (coupe longitudinale, amont à gauche, 0 au biseau) ; `src/ui/plate/windowLayout.ts`, `WindowPlate.svelte` (fenêtre vue de dessus, canal en coupe transversale) ; `tests/design/mouthLayout.test.ts`.
- Modifiés : `src/ui/App.svelte` (planches après la vue d'ensemble), `src/ui/i18n.ts` (13 clés FR/EN).

## Contenu
- Chaque cote porte son origine (P, H, S, C). Les mentions d'interprétation de la fenêtre sont affichées sous les planches.
- Échelle calculée à partir des cotes. Seules les constantes de mise en page sont en dur.

## Absent du modèle, signalé sur les planches
- Longueur du bec et du bouchon : tronçon « non modélisé ».
- Angle du biseau : « non modélisé », biseau dessiné droit.
- Largeur du canal d'air : rectangle pointillé « non modélisée ».
- Position verticale du canal dans le tube : dessiné contre la paroi haute, dit dans la note.
- Hauteur de fenêtre : paramètre de calcul (`docs/modele.md`), donnée en texte, non dessinée.
- Retrait du bouchon : 0 dans le modèle, cote en texte.

## Vérification
- Agent : `npm test` 571 réussis, `npm run check` sans erreur, captures 400 px clair et sombre.
- Session principale : face du bouchon à `plugPosition` (`src/engine/design/whistle.ts` l. 75), cohérent avec la vue d'ensemble. Capture en sombre lisible.
- Non testé : impression.
