# Phase 5, tâche 9 (interface) : enregistrer, exporter, importer

Date : 14/12/2026.

## Fichiers
- Nouveau : `src/ui/ProjectFiles.svelte` (bloc « Fichiers », dans la colonne de l'accord).
- Modifiés : `src/ui/App.svelte` (nom du projet, mode et bornes d'optimisation remontés dans la page, `loadToken`), `src/ui/OptimizePanel.svelte` (mode et bornes en `$bindable` ; les bornes de bonne forme ne sont plus écrasées ; `loadToken` recrée les champs), `src/ui/TuningTable.svelte` (`EditableNote` accepte `frequencyMin/Max`), `src/ui/i18n.ts` (FR et EN).
- Moteur et `src/ui/plate/` : non touchés.

## Comportement
- Enregistrer : `serializeProject` ; téléchargement `<nom>.json`. Bornes écrites `null` si elles valent celles du profil `lowWhistle`.
- Ouvrir : `parseProject` ; remplace cotes, tonalité, tempérament, accord (min, max, poids), air, souffle, mode, bornes, nom. Bornes de mauvaise taille : bornes par défaut et avertissement.
- Export XML : deux boutons (instrument, accord), un fichier chacun (évite le blocage des téléchargements multiples).
- Import instrument : liste `lost` affichée. Perce conique : encadré d'avertissement (le calcul change), boutons « Simplifier et importer » / « Annuler » ; `simplifyBore` seulement après confirmation.
- Import accord : remplace l'accord ; avertit si le nombre de trous diffère.
- Erreurs : `ProjectError` et `WhistleXmlError` traduites depuis le code (+ chemin, détail) ; autre erreur : message générique, jamais de plantage.
- localStorage : non fait. L'enregistrement automatique au démarrage écraserait le projet gardé avant que l'utilisateur ait pu le reprendre ; il faudrait une décision d'interface (bouton « reprendre »).

## Vérifié (Chromium headless, localhost:5174)
- Enregistrer, revenir au plan, rouvrir, réenregistrer : texte JSON identique. Borne modifiée bien écrite dans le fichier.
- Export instrument et accord, revenir au plan, réimporter les deux : mêmes cotes et même accord ; origines devenues `saisie` (attendu).
- SamplePVC-Whistle.xml : proposition de simplification, puis import avec liste `lost` (points intermédiaires, conicité, noms de trous), nom du projet repris.
- Fichier invalide : message d'erreur.
- Captures : mise en page clair/sombre, 1300 px FR (page entière lue), 400 px FR sombre, EN sombre, EN clair téléphone (taper et erreur) : lisibles.
- `npm test` 678 passés ; `npm run check` 0 erreur.

## Non vérifié
- Sélecteur de fichier réel (simulé par `DataTransfer`) ; vrai téléchargement (intercepté) ; Firefox, Safari ; impression (bloc masqué par CSS, non essayé).
- Restauration des bornes modifiées à l'ouverture : écrites dans le fichier, relecture dans les champs non comparée à l'écran.
- Message d'erreur XML : le détail du lecteur reste en anglais.
- Captures claire 1300 EN et claire téléphone FR non refaites.

## Questions
Aucune bloquante. Import d'un accord XML : tonalité et tempérament ne sont pas dans le fichier ; ils restent inchangés (changer la tonalité régénère l'accord).
