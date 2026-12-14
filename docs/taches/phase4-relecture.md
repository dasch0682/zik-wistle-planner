# Relecture de la phase 4

14/12/2026. Relecteur (Opus), lecture seule. Fichier écrit par la session principale à partir de son rapport.

## Résultat
Aucun écart bloquant. Portage ligne à ligne conforme au Java pour `BaseObjectiveFunction`, `HoleSize`, `HolePosition`, `Hole`, `Merged`, les deux `BoreLengthAdjuster`, `ObjectiveFunctionOptimizer` (Brent, BOBYQA un ou deux étages, dépassement attrapé), les fonctions de calibration, les bornes de `whistleDefaults.ts`.
BOBYQA : `bobyqb`, `trsbox`, `altmov`, `prelim` identiques au Java, hormis l'automate réécrit et deux défauts conservés. `rescue` n'existe pas dans commons-math 3.6.1 (commentaire seulement).
A1 est le seul écart voulu (`CentDeviationEvaluator`, `FminmaxEvaluator`). Aucune donnée personnelle.

## Écarts relevés et suite donnée
| # | Gravité | Écart | Suite |
|---|---|---|---|
| 1 | Moyen | Cause avancée des écarts d'optimisation : liste des fonctions `FastMath` fausse (tan, tanh manquants ; exp, pow sont `java.lang.Math`). | Corrigé : commentaire du test et `phase4-optimiseur-calibration.md`. |
| 2 | Moyen | `docs/passation.md` disait encore A1 non tranché. | Corrigé. |
| 3 | Mineur | Tolérance 1e-4 relative sur l'instrument final, trop large. | Resserrée à 1e-5 relative (≈ 3 µm sur une position de 0,3 m). |
| 4 | Mineur | Commentaire périmé ; pas de test A1 de bout en bout ni pour `FminmaxEvaluator`. | Ajouté : `tests/optimization/decisionA1.test.ts`. |
| 5 | Mineur | `WindowHeightObjectiveFunction` sans embouchure : 0 au lieu d'une erreur Java. | Non corrigé : cas impossible pour un whistle. |
| 6 | Mineur | En-tête de `whistleDefaults.ts` sans la mention Java exacte ni `@author`. | Corrigé. |
| 7 | Mineur | Deux classes `DimensionMismatchException`. | Non corrigé : à unifier en phase 5 si un `instanceof` en dépend. |
| 8 | Info | Noms de classe écrits en dur. | Sans effet (aucune sous-classe). |
| 9 | Info | `CentDeviationEvaluator.ts` : en-tête passé de CRLF à LF. | Sans effet. |
| 10 | Info | NOTICE : « Apache 2.0 seule » pour BOBYQA, déduit de l'absence d'entrée dans LICENSE.txt. | Cohérent. |
