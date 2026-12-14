# Phase 4, étape 30 : BOBYQAOptimizer (commons-math3 3.6.1)

Date : 14/12/2026. Décision A4 : porter. Source : `reference/commons-math3-3.6.1-sources/src/org/apache/commons/math3/optim/nonlinear/scalar/noderiv/BOBYQAOptimizer.java` (paquet importé par `ObjectiveFunctionOptimizer.java`).

## Fichiers
- `src/engine/math/BOBYQAOptimizer.ts` (nouveau). Exporte `BOBYQAOptimizer`, `PointValuePair`, `SimpleBounds`, `MultivariateFunction`, `MathIllegalStateException`, `DimensionMismatchException`, `StartPointOutOfBoundsException`, `MINIMUM_PROBLEM_DIMENSION`. Réutilise `TooManyEvaluationsException` (BrentSolver.ts), `GoalType`, `NumberIsTooSmallException` et `OutOfRangeException` (BrentOptimizer.ts).
- `tests/math/BOBYQAOptimizer.test.ts` (nouveau).
- `tools/java-fixtures/src/zik/fixtures/BobyqaFixtures.java` (nouveau), appelé depuis `MakeFixtures.java` (une ligne, mention de modification datée).
- `fixtures/java/math/bobyqa.json` (nouveau, 440 ko). `fixtures/java/index.json` : une ligne ajoutée à `files`.
- `NOTICE`, `docs/fixtures.md` : complétés.

## Licence
- En-tête Apache 2.0 de commons-math gardé, puis provenance et « Modified 2026-12-14 ».
- `licenses/commons-math3-LICENSE.txt` : l'annexe des travaux tiers ne cite ni BOBYQA ni le code Fortran de Powell (elle cite SciPy pour BracketFinder et PowellOptimizer, Gaia, rjbesl, etc.). Seule la javadoc de la classe dit « translated and adapted from the Fortran version ». Signalé tel quel en tête du fichier et dans NOTICE : Apache 2.0 seule.

## API (proche de BrentOptimizer.ts)
- `new BOBYQAOptimizer(nInterpolationPoints, initialTrustRegionRadius, stoppingTrustRegionRadius)`.
- `optimize(goal, f, maxEval, initialGuess, bounds: SimpleBounds): PointValuePair`. Tous les arguments sont obligatoires : WIDesigner les passe toujours. `MaxIter` n'est pas porté (BOBYQA n'incrémente jamais le compteur d'itérations).
- `getEvaluations()`, `getMaxEvaluations()`, `getGoalType()`, `getStartPoint()`, `getLowerBound()`, `getUpperBound()`.
- Le même optimiseur peut servir deux fois (comme `runBobyqa` en deux étapes). Le rayon initial réduit par `setup()` reste dans l'objet, comme en Java.

## Choix de portage
- Ordre des opérations flottantes du Java. `FastMath.max/min/abs/sqrt` remplacés par `Math.*` : mêmes résultats (sqrt correctement arrondie ; max/min/abs mêmes règles pour NaN et ±0).
- Divisions entières Java : `Math.trunc` (tous les opérandes sont positifs).
- Les automates à étiquettes (`switch` avec chute) de `bobyqb` et `trsbox` sont écrits en chaîne de `if (state === …)` ; chaque bloc fixe l'état suivant. `noFallthroughCasesInSwitch` interdit la chute.
- `ArrayRealVector` et `Array2DRowRealMatrix` réduits à des classes internes (Float64Array, `getEntry`/`setEntry`), pour garder le texte du Java. `operate` et `ebeMultiply` reproduits (somme depuis 0).
- Non portés : `printState`, `printMethod`, `caller`, `PathIsExploredException` (jamais levée : toutes ses utilisations sont commentées), constructeur à un argument.
- Branche `npt > 2n+1` de `prelim` portée quand même (petite), testée par un cas à 6 points ; WIDesigner ne l'utilise pas.
- Messages d'exception : celui de `MathIllegalStateException` est identique au Java (« trust region step has failed to reduce Q ») ; vquad est dans `argument`. Les autres messages diffèrent du Java (formats localisés non portés), les classes sont les mêmes (`StartPointOutOfBoundsException` porte le `name` Java NumberIsTooSmall/TooLargeException).

## Défauts du Java conservés (commentés dans le code)
1. `bobyqb`, état 60 : `state = 650; break;` est dans une boucle `for`. Le `break` ne sort que de la boucle, puis `state = 680` l'écrase. Le saut vers 650 du Fortran n'a jamais lieu depuis cet endroit.
2. `trsbox`, état 120 : même schéma. `state = 100; break;` sort de la boucle, puis `state = 210`. La variable est fixée (xbdi, nact) mais les autres variables ne sont pas examinées et le retour à 100 n'a pas lieu.
Les deux chemins sont parcourus par les fixtures, vérifié par une copie instrumentée hors dépôt : défaut 1 dans `quadratic-6d-active-bounds`, `quadratic-4d-start-near-bounds`, `two-stage-6d`, `poly-b-6d`, `poly-e-6d-trust-region-failure` ; défaut 2 (côté borne haute, `tempb <= 0`) dans `poly-a-5d`.

## Référence Java
`BobyqaFixtures` lance le BOBYQA de commons-math3 3.6.1 avec 2n+1 points (6 pour un cas), le rayon initial de `BaseObjectiveFunction.getInitialTrustRegionRadius` (réécrit, l. 360-391) et le rayon final 1e-8 × rayon initial, MaxEval 10 000 (3 000 pour les polynômes, 30 pour le cas d'exception). 13 cas, 14 étapes : voir `docs/fixtures.md`. Les fonctions n'utilisent que +, −, ×, `abs`.
Les cinq polynômes `poly-a` à `poly-e` (coefficients k/8, exacts) ont été choisis par une recherche aléatoire côté TypeScript, parce qu'ils atteignent des branches non couvertes (bornes dans `altmov`, `itest >= 3`, `scaden <= biglsq/2`, défaut 2, exception vquad ≥ 0). Leurs valeurs de référence viennent du Java.
Régénération : `scripts/make-fixtures.sh` lancé trois fois. `git diff --stat fixtures/` : seul `index.json` change (une ligne). `bobyqa.json` identique entre deux passages (`cmp`).

## Résultat
- Identité au bit près : nombre d'évaluations, chaque point évalué, chaque valeur, point et valeur finaux, pour les 13 cas. Le test l'exige (`Object.is`, en plus de la tolérance 1e-12).
- `TooManyEvaluationsException` : `getEvaluations()` = maxEval + 1 (31), comme l'`Incrementor` Java ; 30 évaluations faites.
- `MathIllegalStateException` (`poly-e`) : levée après 95 évaluations, comme en Java.
- `npm run check` et `npm test` (30 fichiers, 399 tests) passent.

## Non couvert
Branches jamais atteintes, ni par les fixtures ni par 20 000 tirages aléatoires : dans `trsbox`, `resid <= 0`, `delsq <= 0` après une borne, `tempa <= 0` (défaut 2, côté borne basse), `sdec <= 0`, `iact >= 0 && isav === iu` ; dans `bobyqb`, mise à jour de GOPT quand `getEvaluations() > npt` à l'état 20 (inaccessible sans RESCUE, non porté en amont) ; `GoalType.MAXIMIZE` (inutilisé par WIDesigner). Ces lignes sont portées mais non vérifiées contre le Java.
