# Phase 4, étape 23 : FmaxEvaluator, FminEvaluator, FminmaxEvaluator

Date : 14/12/2026. Commit Java : 786ca5b.

## Fichiers
- `src/engine/modelling/{FmaxEvaluator,FminEvaluator,FminmaxEvaluator}.ts` (nouveaux), `CentDeviationEvaluator.ts` (A1).
- `tests/modelling/FmaxFminFminmaxEvaluator.test.ts` (nouveau), `CentDeviationEvaluator.test.ts` (cas A1 réécrit).

## Choix
- Fmax et Fmin : tuner par défaut `LinearVInstrumentTuner()` (niveau 5), comme le Java. 400 si échec ou fréquence prédite absente (NPE de déballage rattrapée), 0 sans fréquence mesurée.
- Fminmax : tuner par défaut `SimpleInstrumentTuner`. Un fmax/fmin prédit absent lève l'exception comme le NPE Java ; l'écart déjà calculé est conservé (ex. 4·Δmax si fmin prédit absent), sinon 1200.
- A1 : chaque écart reste à l'indice de son doigté ; un doigté sans cible vaut 0. Écart volontaire avec le Java, commenté (CentDeviation et Fminmax). Fmax et Fmin n'avaient pas le défaut.

## Tests
- Fixtures `evaluators.fmax_linearV5`, `fmin_linearV5`, `fminmax_linearV5` pour les 5 cas, tolérance absolue 1e-8 cents : passent. Aucune valeur de référence modifiée.
- Cas A1 (`optimization/index-shift.json`) : le point de 13 dimensions suppose `HoleObjectiveFunction` (non portée). Le test utilise donc un tuner factice qui prédit la fréquence donnant l'écart Java de chaque doigté (champ `fingerings[].error`). Il vérifie l'indexation et la norme, pas l'acoustique.
  - Notre vecteur = vecteur Java remis à sa place (doigté 2 = 0).
  - Σ w_i e_i² (w = indice + 1) : Java 155 628,2 (`javaNorm`), nôtre 168 501,8 (`alignedNorm_notJava`), à 1e-6 près.
- `tests/support/inputs.ts` ne lit que `fixtures/inputs/` : le tuning du cas A1 est reconstruit depuis SamplePVC-tuning (comme le dit l'en-tête du XML) et ses fréquences sont comparées au XML.
- Incertain : `alignedNorm_notJava` est calculé par les outils du projet, pas par WIDesigner.
