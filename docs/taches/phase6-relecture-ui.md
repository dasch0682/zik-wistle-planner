# Phase 6, tâche 2 : remarques d'interface de la relecture

Date : 14/12/2026. Source : `docs/taches/phase5-relecture.md` (R4, R9 à R13).

## Fait
- R10 : les deux effets qui réécrivaient les bornes sont supprimés de `OptimizePanel.svelte`. Les bornes sont remises par des gestionnaires : changement de mode et bouton « par défaut » (`resetBounds`), chargement d'un projet ou d'un XML et choix d'un plan (`fitBounds` dans `App.svelte`, appelé par `onloaded` et `reset`). Les champs sont recréés par `{#key boundsVersion-loadToken}`. `reset()` incrémente maintenant `loadToken`.
- R11 : un champ de borne vidé ou illisible garde la dernière valeur valide (le champ la réaffiche). Choix : le plus simple. Enregistrer n'est donc plus bloqué.
- R12 : `describeEngineError` (`i18n.ts`) traduit le message du moteur en FR et EN (niveau de souffle, bornes, nombre de mesures, conception invalide via `t.issues`). Message inconnu : amorce traduite puis message d'origine en anglais. Utilisé par `OptimizePanel` et `CalibratePanel` (y compris `worker.onerror`).
- R9 : Appliquer ne touche plus une cote que l'optimiseur n'a pas changée (écart <= 1e-9 mm, bruit d'arrondi mm/m), donc origine et décimales conservées.
- R4 : commentaire de `calibrate.ts` (type `CalibrationMode`) : le menu Java n'offre que le calibrateur combiné ; fenêtre seule et beta seule ne sont pas des entrées de menu.
- Test : `tests/design/engineErrors.test.ts` (lie la table de traduction aux messages réels des façades).

## Suite autorisée (même jour)
- R13 : état `optProfile` dans `App.svelte`, lié à `ProjectFiles.svelte` (`bind:optProfile`) et transmis à `OptimizePanel` (`profile`). À l'ouverture, le profil du fichier est conservé ; à l'enregistrement, il est réécrit (plus de `'lowWhistle'` en dur) ; bornes par défaut et `fitBounds` suivent le profil ; texte d'aide `boundsHelpJava` (FR, EN) pour le profil `java`. Le choix d'un plan remet `lowWhistle`.
- R12 complet : classe `RunError extends RangeError` avec `code` (`blowingLevel`, `bounds`, `measures`) dans `study.ts`, levée par `study.ts`, `optimize.ts`, `calibrate.ts`. Les workers transmettent `code` et, pour `DesignError`, les codes `issues`. `describeEngineError` (`i18n.ts`) traduit par code ; repli : amorce traduite plus message anglais. Les panneaux gardent l'info brute (`errorInfo`), donc le texte suit un changement de langue. Test `tests/design/engineErrors.test.ts` adapté. `predictTuning.ts` (niveau de souffle) garde son `RangeError` : le chemin de l'interface passe par `checkInputs`.

## Vérifications
- `npm run check` : 0 erreur. `npm test` : 54 fichiers, 683 tests verts, 1 ignoré.
- R13 non testé au navigateur ni par test automatique (ProjectFiles est un composant).
- Non vérifié au navigateur (R10, R11) : aucun outil de pilotage de navigateur disponible dans cette session (pas de module Playwright). À faire à la main : changer le mode, ouvrir un projet, vider un champ de borne puis Enregistrer, vérifier l'absence d'`effect_update_depth_exceeded` dans la console.
- R9 vérifié seulement par lecture (pas de test automatique de `apply`).
