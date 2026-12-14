# Phase 4, étapes 31 et 32 : optimiseur et fonctions de calibration

Date : 14/12/2026. Commit Java : 786ca5b.

## Fichiers
- `src/engine/optimization/` : `ObjectiveFunctionOptimizer`, `WindowHeightObjectiveFunction`, `BetaObjectiveFunction`, `WhistleCalibrationObjectiveFunction` (nouveaux) ; `whistleDefaults.ts` complété (`getWhistleCalibrationDefaultBounds`, WhistleStudyModel l. 328-353).
- Tests : `tests/optimization/{calibrationObjectiveFunctions,ObjectiveFunctionOptimizer,whistleOptimizationTest}.test.ts`, aide `tests/optimization/studyHelpers.ts`.

## Porté
- `ObjectiveFunctionOptimizer` : branches Brent et BOBYQA (un ou deux étages, `runBobyqa` l. 494-523, second étage avec MaxEval − évaluations du premier). `TooManyEvaluationsException` attrapée : le dernier point évalué reste dans l'instrument, l'optimisation « réussit » (l. 229-232) ; l'exception est lisible par `getLastException()`. Autre exception : `false`, comme le Java. Statistiques initiale/finale/ratio.
- CMA-ES, DIRECT, Simplex, Powell, multistart, annulation : non portés (A5). Demandés, ils lèvent `UnsupportedOptimizerException` avant toute évaluation. Pas de messages sur la console.
- `WindowHeightObjectiveFunction` : branche trou d'embouchure (flûte traversière) non portée. Sans fipple : point 0.0, `setGeometryPoint` ne change rien (comme le Java sans les deux parties).

## Résultats
- `evaluation` des 6 fixtures de calibration : 1e-12, sans élargissement (42 tests).
- `optimization` des 12 fixtures : 1e-12 impossible, tolérances élargies localement (en tête de `ObjectiveFunctionOptimizer.test.ts`).
  - Mesure : la norme initiale diffère déjà de 3e-15 à 1,3e-14 (relatif) avant le premier pas de l'optimiseur. L'optimiseur n'est donc pas en cause : BOBYQA reste identique au bit au Java sur les fonctions arithmétiques (`tests/math/BOBYQAOptimizer.test.ts`).
  - Cause probable (corrigée à la relecture) : le Java utilise `FastMath` pour tanh et tan (`DefaultHoleCalculator` l. 227, 250), log (`Tube` l. 202, `Note` l. 120) et sin, cos, sinh, cosh (via `Complex`) ; nous utilisons `Math` de V8 (derniers bits). exp et pow sont `java.lang.Math` côté Java (`PhysicalParameters` l. 130-187). Les optimiseurs comparent des valeurs, la trajectoire change.
  - Brent (4 cas) : même nombre d'évaluations ; point final à 1,5e-12 relatif.
  - BOBYQA (8 cas) : nombre d'évaluations de −17 % à +16 % (test : ±25 %) ; norme finale à 1,9e-12 relatif (test : 1e-10) ; point final à 4,1e-8 (m, ou beta) près (test : 1e-7 absolu) ; vecteur d'erreur final à 1e-2 cents (test).
- `WhistleOptimizationTest` : `optimizationTest` (4 étapes) et `calibrationTest` passent : point de départ perturbé identique au Java (1e-12), comparaisons et normes du test Java vérifiées, instrument final proche du Java (1e-4 relatif, norme finale 1e-8). `roughCutTest` : `it.skip` (DIRECT, A5).

## Durée
Les tests d'optimisation durent environ 25 s (`ObjectiveFunctionOptimizer`) et 10 s (`whistleOptimizationTest`) ; `npm test` entier : environ 35 s. Délai par test fixé à 600 s.

## À savoir
- Le même `Instrument` ne doit pas être réutilisé d'un cas à l'autre (conversion en mètres sur place) : chaque test recharge le cas.
- Écart d'ulp de l'évaluateur : si on veut une trajectoire identique au Java, il faudra porter `FastMath` (tan, tanh, log, sin, cos, sinh, cosh). Non décidé.
