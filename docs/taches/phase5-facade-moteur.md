# Phase 5 : façade moteur (tâches 7 et 8, partie moteur)

Date : 14/12/2026. Aucune interface touchée. Rien de committé.

## Fichiers
- `src/engine/design/optimize.ts` : `optimizeHoles(design, options)`, `defaultHoleBounds(mode, n, profile)`.
- `src/engine/design/calibrate.ts` : `calibrate(design, options)`, `defaultCalibrationBounds(mode)`.
- `src/engine/design/study.ts` : câblage commun (suit `WhistleStudyModel.getObjectiveFunction`, `StudyModel.initializeTuner` et `optimizeInstrument`), progression, annulation, retour du `Instrument` vers un `Design`.
- `src/engine/design/predictTuning.ts` : seule modification, `toInstrument` et `toTuning` exportés.
- `tests/design/optimizeCalibrate.test.ts` : 19 tests.

## Utilisation
- `optimizeHoles(design, { mode: 'size' | 'position' | 'both', air?, blowingLevel?, bounds?, profile?, maxEvaluations?, onProgress?, progressEvery?, shouldCancel? })`. Les modes correspondent aux entrées du menu Java « Hole Size », « Hole Spacing » (PRESERVE_TAPER) et « Hole Size+Spacing » (`WhistleStudyModel` l. 400-408, 445-447).
- Résultat : `design` optimisé (mm), `initialNorm`, `finalNorm` (somme pondérée des écarts au carré, en cents), `evaluations`, `before` et `after` (accord prédit note par note, avec cents), `bounds` utilisées, `succeeded`, `cancelled`.
- Bornes : en mm, même disposition que le Java (taille : n diamètres ; position : longueur de perce puis n écarts ; les deux : longueur, n écarts, n diamètres). Défaut : profil `lowWhistle` (A3). `profile: 'java'` donne les bornes du Java.
- `calibrate(design, { mode: 'window' | 'beta' | 'both', measured: [{ fmin, fmax }] par note, ... })` : fenêtre sur fmax (`FmaxEvaluator`), beta sur fmin (`FminEvaluator`), les deux sur fmin et fmax (`FminmaxEvaluator`). Les mesures remplacent frequencyMin et frequencyMax des notes ; la fréquence cible n'est pas utilisée. Résultat : `design`, `windowHeight`, `beta`, normes, évaluations, `before`, `after`. Bornes par défaut Java (fenêtre 0,1 à 20 mm, beta 0,2 à 1,0).
- Air par défaut : souffle (A2). Niveau de souffle par défaut : 5 (A6).

## Poids d'optimisation
Le moteur les gère déjà : `Fingering.getOptimizationWeight` (non défini = 1, négatif = 0), `calcNorm` ignore les poids nuls, `getNrNotes` ne compte que les poids positifs. La façade passe `optimizationWeight` de chaque `TargetNote` tel quel. Rien d'ajouté.

## Progression et annulation
- Progression : faisable simplement, en enveloppant `objective.value` (appel tous les `progressEvery` évaluations, 25 par défaut). `{ evaluations, maxEvaluations, norm, bestNorm }`. Le Java n'a rien de tel.
- Annulation : le Java a `setCancel` (non porté en phase 4). Ici `shouldCancel()` est interrogé avant chaque évaluation et lève une exception interne. Dans un Worker, le calcul est synchrone et ne lit pas les messages : il faut lire un drapeau `SharedArrayBuffer` dans `shouldCancel` (demande en-têtes COOP/COEP à l'hébergement), ou appeler `worker.terminate()`. Après annulation, le design rendu est celui reçu (le point en cours n'est pas un résultat).

## Vérifié (tests)
- Les 12 fixtures `optimization/` et `calibration/` (deux cas, trois fonctions chacune) passent par la façade, profil `java` : norme initiale 1e-12, Brent exact (évaluations identiques), BOBYQA mêmes tolérances que `tests/optimization/ObjectiveFunctionOptimizer.test.ts` (norme finale 1e-10, cotes 1e-4 mm, évaluations à 25 %). Le design d'entrée n'est pas modifié.
- Bornes `lowWhistle` : valeurs en mm (800, 60, 16) et profil par défaut ; bornes de mauvaise longueur ou inversées refusées.
- Poids : norme initiale = somme poids x cents au carré (poids 3, 0, -4, 1) ; un poids différent change le résultat.
- Progression (appels à 5, 10, ... 30) et annulation.
- `npm test` : 622 réussis, 1 ignoré. `npm run check` : 0 erreur.

## Non vérifié ou limites
- Le test des poids compare à nos propres cents (`predictTuning`), pas à une fixture Java avec poids variés : il n'y en a pas. Le calcul du poids par doigté suit la décision A1 (écart volontaire documenté).
- Un design hors bornes est ramené dans les bornes avant la première évaluation (`getInitialPoint`, comme le Java). Avec `lowWhistle`, par exemple un trou plus petit que 4 mm sera agrandi : `initialNorm` est alors celle du point ramené, pas celle du design reçu. `before` est celui du design reçu.
- Pas de test dans un vrai Worker ; le code n'utilise ni DOM ni Node.
- Non portés : optimiseurs globaux (DIRECT, A5), CMA-ES, `preferredOptimizerType`, regroupement de trous, contraintes XML.
- Durée : de 1 à quelques secondes par optimisation sur les cas testés (la suite complète de 19 tests : 43 s). Non mesuré sur navigateur.

## Question
Annulation dans un Worker : drapeau `SharedArrayBuffer` (en-têtes COOP/COEP requis, à l'hébergement statique) ou `terminate()` (sans état intermédiaire, simple) ? Recommandation : `terminate()` pour la v1, la façade accepte déjà `shouldCancel` pour plus tard.
