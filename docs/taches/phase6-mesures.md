# Phase 6, tâche 1 : mesures de calibration dans le projet

Date : 14/12/2026. Décision E8 (option 2). Aucun chiffre nouveau.

## Fait
- `src/engine/design/project.ts` : version 2 écrite ; versions 1 et 2 lues. Les mesures sont les `tuning[i].frequencyMin/frequencyMax`, déjà dans le format (comme les fmin/fmax du Tuning Java). Pas de nouveau champ.
- `src/ui/CalibratePanel.svelte` : le tableau lit et écrit `tuning[i].frequencyMin/Max` (`tuning` devient `$bindable`) ; `App.svelte` passe `bind:tuning`. L'import d'un accord XML (déjà copié dans `tuning`) remplit donc le tableau. `ProjectFiles.svelte` inchangé.
- `src/ui/i18n.ts` : `describeEngineError` ne répète plus un même message et ajoute le numéro de trou (workers : `issues` = `{code, hole}`) ; texte `measuresHelp` (FR, EN) complété.
- Tests : `tests/design/project.test.ts` (v2 écrite, v1 vers v2 puis v2 vers v2, `Optimized-D-tuning.xml` : 13 plages, note E 630 à 669 lues dans le fichier), `tests/design/engineErrors.test.ts` (doublon, trou).

## Limites
- Le `frequencyMin/Max` d'un accord sert aussi de plage cible pour l'optimisation ; mesures et plages cible partagent donc les mêmes champs, comme dans le Java.
- Changer de tonalité, de tempérament ou de plan, ou importer un accord sans fmin/fmax : les mesures sont reprises par indice si le nombre de notes ne change pas ; sinon effacées avec un message (`measuresDropped`, FR/EN).
- `OptimizePanel.svelte` : la clé de péremption ignore fmin/fmax des notes ayant une fréquence (le Java n'utilise fmax que sans fréquence).
- `CalibratePanel.svelte` : une saisie partielle invalide (« 1e ») ne vide plus le champ.
- Navigateur : l'enregistrement v2 d'une mesure a été vérifié par la session principale.
- `npm run check` 0 erreur ; `npm test` 688 réussis, 1 ignoré.
