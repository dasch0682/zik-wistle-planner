# Phase 6, tâche 1 : mesures de calibration dans le projet

Date : 14/12/2026. Décision E8 (option 2). Aucun chiffre nouveau.

## Fait
- `src/engine/design/project.ts` : version 2 écrite ; versions 1 et 2 lues. Les mesures sont les `tuning[i].frequencyMin/frequencyMax`, déjà dans le format (comme les fmin/fmax du Tuning Java). Pas de nouveau champ.
- `src/ui/CalibratePanel.svelte` : le tableau lit et écrit `tuning[i].frequencyMin/Max` (`tuning` devient `$bindable`) ; `App.svelte` passe `bind:tuning`. L'import d'un accord XML (déjà copié dans `tuning`) remplit donc le tableau. `ProjectFiles.svelte` inchangé.
- `src/ui/i18n.ts` : `describeEngineError` ne répète plus un même message et ajoute le numéro de trou (workers : `issues` = `{code, hole}`) ; texte `measuresHelp` (FR, EN) complété.
- Tests : `tests/design/project.test.ts` (v2 écrite, v1 vers v2 puis v2 vers v2, `Optimized-D-tuning.xml` : 13 plages, note E 630 à 669 lues dans le fichier), `tests/design/engineErrors.test.ts` (doublon, trou).

## Limites
- Le `frequencyMin/Max` d'un accord sert aussi de plage cible pour l'optimisation ; mesures et plages cible partagent donc les mêmes champs, comme dans le Java.
- Régénérer l'accord (changement de tonalité) efface les mesures. Pas vérifié dans le navigateur.
- `npm run check` 0 erreur ; `npm test` 688 réussis, 1 ignoré.
