# Phase 5, tâche 0 : découpage de App.svelte

Date : 14/12/2026. Refactorisation sans changement de comportement ni de rendu.

## Fichiers
- Nouveau `src/ui/TuningTable.svelte` : tableau d'accord (nom, doigté, cible, prédit, cents), bouton d'ajout, aide et décompte des notes sans plage. Exporte le type `EditableNote` (bloc `<script module>`). Props : `tuning` (liable), `notes`, `valid`, `holeCount`, `t`.
- Nouveau `src/ui/AirSettings.svelte` : bloc « Réglages avancés » (air soufflé/ambiant, température, pression, humidité, CO2, niveau de souffle). Props : `air` et `blowingLevel` (liables), `t`. Garde son propre compteur `version` pour recréer les champs au changement de préréglage.
- `src/ui/App.svelte` : 554 -> 348 lignes. Reste : en-tête, cotes, tonalité et tempérament, messages d'erreur, planches. Styles propres au tableau et aux réglages déplacés avec les composants (règles communes dupliquées : `button`, `input`, `.settings`).
- `i18n.ts` inchangé.

## Écart noté
- `version` d'App ne recrée plus les champs d'air au « Revenir au plan » : l'air n'est pas modifié par ce bouton, donc rien de visible ne change.

## Vérification
- `npm run check` : 0 erreur, 0 avertissement. `npm test` : 603 réussis, 1 ignoré.
- Captures Chromium headless (1300 x 1800) avant/après, FR et EN : PNG identiques octet pour octet. DOM identique aux hachages de classes Svelte près.
- Non vérifié : interactions (clic sur un trou, ajout/suppression de note, boutons d'air, niveau de souffle), bloc avancé déplié, thème sombre, impression, téléphone. Le code déplacé est identique ligne à ligne.
