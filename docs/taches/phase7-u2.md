# Phase 7, U2 : couleur d'alerte réservée aux actions

Date : 14/12/2026.

## Passé en texte neutre
- `App.svelte` : hypothèses provisoires, air et souffle, hauteur de fenêtre.
- `plate/StepsPlate.svelte`, `WindowPlate.svelte`, `MouthPlate.svelte` : légendes sous la planche (ordre des trous, hauteur de fenêtre, réserves).
- `OptimizePanel.svelte`, `CalibratePanel.svelte` : « Calcul arrêté » (suite d'un geste de l'utilisateur).
- `DimField.svelte` : marque « hypothèse » (garde sa bordure tiretée).

## Éléments restants en couleur d'alerte
| Élément | Action attendue |
|---|---|
| `.error` (problèmes de cotes, calcul, optimisation, calibration) | corriger ou relancer |
| Ø ext. à mesurer (`templateOuterAssumed`, App) | mesurer le tube avant de percer |
| Ø ext. incohérent (`outerMismatch`) | corriger une cote |
| Mesures effacées (`measuresDropped`) | ressaisir les fréquences |
| Bornes du fichier ignorées (`projectBoundsIgnored`, App) | vérifier les bornes |
| Cotes ou accord invalides (`invalid-note`, deux panneaux) | corriger avant de calculer |
| Aucune mesure saisie (`measuredNone`) | saisir une fréquence |
| Calcul non abouti (`optimizeNotConverged`, `calibrateNotConverged`) | revoir les réglages, relancer |
| Valeur à la borne (`bound-warnings`) | revoir les bornes ou le modèle |
| Résultat périmé (`optimizeStale`, `calibrateStale`) | relancer |
| Note sans plage de jeu (`.silent`, TuningTable) | revoir la note ou les cotes |
| Fichiers : avis `warn` et `error` | vérifier l'import ou recommencer |
| Fichiers : dialogue d'alésage conique (`.taper`) | confirmer ou annuler |

`weightRounded` (TuningTable) utilise `--warn`, non défini : il s'affiche déjà en texte neutre.

## Correctif gabarit
`plate/TemplatePlate.svelte` : la page 1 imprime une ligne « * » par réserve distincte (longueur et largeur de fenêtre).
