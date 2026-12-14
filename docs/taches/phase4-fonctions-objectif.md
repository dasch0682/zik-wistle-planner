# Phase 4, étapes 24 à 29 : fonctions objectif des trous

Date : 14/12/2026. Commit Java : 786ca5b.

## Fichiers
- `src/engine/optimization/` : `Constraint`, `Constraints`, `DimensionMismatchException` (remplace celle de commons-math), `BaseObjectiveFunction`, `HoleSizeObjectiveFunction`, `BoreLengthAdjustmentInterface`, `BoreLengthAdjuster`, `BoreLengthAdjusterPreserveTaper`, `BoreLengthAdjusterMoveBottom`, `HolePositionObjectiveFunction`, `MergedObjectiveFunction`, `HoleObjectiveFunction`, `whistleDefaults` (bornes de `WhistleStudyModel.getObjectiveFunction`, lignes citées).
- Modifiés : `geometry/BorePoint.ts` (`getInterpolatedExtrapolatedBoreDiameter`), `geometry/Instrument.ts` (`sortList`), `util/SortedPositionList.ts` (`get(index)`). En-têtes mis à jour.
- Tests : `tests/optimization/{holeObjectiveFunctions,optimizerSettings,BoreLengthAdjuster}.test.ts`.

## Résultat
`npm run check` et `npm test` passent. Les 6 fixtures (`evaluation`) passent à 1e-12 relatif, sans élargissement : bornes, noms des contraintes, point géométrique et initial, vecteur d'erreur et valeur aux 5 points, géométrie après `setGeometryPoint`, instrument entier (positions, diamètres, hauteurs des trous).
Non comparé au Java (calcul à la main, dit dans les tests) : réglages de l'optimiseur, rayons, écarts-types, tassement de perce, extrapolations.

## Choix et écarts
- Pas de surcharges en TypeScript : `value(point: number[] | number)` ; le `setConstraints()` abstrait du Java s'appelle `setDefaultConstraints()`.
- Les adjusteurs lisent leur parent par `getNrDimensions()` et `getCalculator()` (en Java, champs de paquet).
- `Constraints.setLowerBounds/setUpperBounds` gardent le tableau reçu, sans copie, comme le Java (alias avec ceux de la fonction objectif). Les objets `Constraint` des composants sont partagés avec la fusion.
- `PRESERVE_BELL` et `PRESERVE_BORE` : l'adjusteur lève une erreur (non portés).
- Défaut Java conservé : pour `HoleObjectiveFunction` et `HolePosition`, les affectations de bornes gardent l'ordre du Java (sans effet à 6 trous).

## Non porté, à signaler
- Multistart (`rangeProcessor`, `isMultiStart`, `isOptimizerMatch`) et la branche multistart de `getNrInterpolations`.
- Annulation (`cancel`, `setCancel`, `OperationCancelledException`).
- `setConstraintsBounds`, `setConstraints(Constraints)`, `convertBound`, `HoleGroups`, lecture XML des contraintes.
- L'optimiseur et la partie `optimization` des fixtures.

## Incertain
- `getNrInterpolations` CMA-ES : `Math.log` au lieu de `FastMath.log`. Ne change le résultat que si 5·ln(n) est à moins de 1e-15 d'un entier.
- `tests/support/inputs.ts` ne lit pas les noms des points de perce : non comparés.
