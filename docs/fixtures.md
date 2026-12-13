# Données de référence (fixtures)

État au 13/12/2026, phase 2.

## À quoi elles servent

Ce sont des résultats calculés par le code Java de WIDesigner. Chaque classe portée en TypeScript sera testée contre ces résultats. Toute formule portée a un test comparé à une fixture (voir `CLAUDE.md`).

Source : dépôt WWIDesigner, commit `786ca5b35443cb3c1a14c6f4117b87345aa94d64` (cloné dans `reference/`, ignoré par git).

## Régénérer

```sh
scripts/make-fixtures.sh
```

Il faut un JDK 8 (`java`, `javac`) et le clone dans `reference/WWIDesigner`. Pas d'accès réseau.
Le script vérifie le commit. Il compile WIDesigner si besoin, copie les entrées, compile et lance le programme. Durée : environ 75 s.
Les messages de WIDesigner pendant les optimisations vont dans `build/java-fixtures/run.log`.

Reproductibilité : trois passages, dont deux après suppression de `build/` et de `fixtures/java/`, donnent des fichiers identiques au bit près (`diff -r`).

## Organisation

| Chemin | Contenu |
|---|---|
| `scripts/make-fixtures.sh` | Script unique. |
| `tools/java-fixtures/src/zik/fixtures/` | Programme Java autonome : `MakeFixtures`, `OptimizationFixtures`, `Json`. |
| `tools/java-fixtures/stubs/` | Constante XMLUnit pour la compilation (voir plus bas). |
| `fixtures/inputs/` | XML d'exemple copiés de WWIDesigner. Chacun commence par un commentaire : source, commit, chemin d'origine, licence GPL v3 ou ultérieure. Contenu inchangé sinon. |
| `fixtures/java/` | Sorties JSON (et un XML dérivé). |
| `build/` | Classes compilées, journal. Ignoré par git. |

## Format des sorties

- JSON indenté, une valeur par champ.
- Nombres en pleine précision : `Double.toString` s'il redonne exactement le même double, sinon 17 chiffres significatifs. NaN et infini deviennent `null`.
- `null` signifie aussi « le Java n'a pas de valeur » (pas de plage de jeu, pas de cible).
- Complexes : `{"re": …, "im": …}`. Matrice de transfert : `[[pp, pu], [up, uu]]`. Vecteur d'état : `{p, u, Z}`.
- Chaque fichier commence par un `header` : version de Java, commit WIDesigner, version de commons-math3, réglages par défaut du solveur de Brent, jeux d'air, unités de chaque champ.
- Pas de date d'exécution dans les fichiers.

Unités principales :
- longueurs en m, sauf les champs marqués `mm` (`finalInstrument`, comparaisons du test Java) ;
- fréquences en Hz ;
- écarts en cents, `Note.cents(cible, prédite)` ;
- impédances en kg/(m⁴·s) ;
- températures en °C, pressions en kPa, humidité en %, CO2 en mol/mol.

## Contenu des fichiers

### `fixtures/java/index.json`
Liste des cas et de tous les fichiers produits.

### `physical-parameters.json`
`PhysicalParameters` pour les deux jeux d'air :
- accesseurs publics (célérité, rho, eta, gamma, kappa, cp, xv…) ;
- tous les champs privés de type double, lus par réflexion (dont Prandtl, `mEpsilonConstant`, `mWaveNumber1`) ;
- valeurs dérivées à 4 fréquences et 4 rayons : nombre d'onde, Z0, epsilon, nombre d'onde complexe.

### `bricks/tube.json`
Fonctions statiques de `Tube` : `calcZload`, `calcR`, `calcZflanged`, matrices de cylindre et de cône (cône divergent, convergent, rayons presque égaux).

### `tuning/<cas>.json`
Accord prédit, par doigté, pour les deux jeux d'air :
- `linearV` : `LinearVInstrumentTuner`, niveaux de souffle 0, 5 et 10. Fréquence nominale, fmin, fmax, écart en cents. Paramètres internes (fractions, droite de vitesse).
- `simple` : `SimpleInstrumentTuner` (zéro de réactance).
- `evaluators` : vecteurs d'erreur de `CentDeviationEvaluator` (LinearV 0, 5, 10 et Simple), `FmaxEvaluator`, `FminEvaluator`, `FminmaxEvaluator` (LinearV 5).
- `airComparison` : écart en cents entre air ambiant et air souffle, niveau 5.

### `bricks/<cas>.json`
Air souffle seulement :
- géométrie après conversion en mètres (composants, headspace, gainFactor) ;
- impédance d'entrée Z, gain de boucle et réflectance par doigté, à la fréquence cible et à 250, 500, 750, 1000, 1500, 2000 et 3000 Hz ;
- matrices isolées à 500, 1000 et 2000 Hz : chaque section de perce, chaque trou ouvert et fermé, terminaison ouverte et fermée, fenêtre (Z, matrice, headspace) ;
- chaîne complète terminaison → embouchure, étape par étape, pour le doigté tout fermé et le doigté le plus ouvert. La chaîne recalculée est identique au bit près à `calcZ`.

### `optimization/<cas>-<fonction>.json` et `calibration/<cas>-<fonction>.json`
Cas : `optimized-d` et `samplepvc`, chacun avec son accord. Fonctions : `HolePositionObjectiveFunction`, `HoleSizeObjectiveFunction`, `HoleObjectiveFunction` ; `WhistleCalibrationObjectiveFunction`, `WindowHeightObjectiveFunction`, `BetaObjectiveFunction`.
- `evaluation` : bornes, noms des contraintes, point géométrique, point initial, puis valeur de la fonction objectif et vecteur d'erreur en 5 points fixes. Géométrie de l'instrument après `setGeometryPoint`.
- `optimization` : optimiseur et réglages, nombre d'évaluations, point et norme de départ, point et norme finaux, vecteur d'erreur final, instrument final en m et dans l'unité du fichier (mm).

Câblage, repris de `WhistleStudyModel.getObjectiveFunction` :
- trous : `CentDeviationEvaluator` + `LinearVInstrumentTuner(5)` ;
- `WhistleCalibrationObjectiveFunction` : `FminmaxEvaluator` + LinearV(5) ;
- `WindowHeightObjectiveFunction` : `FmaxEvaluator` + LinearV(5) ;
- `BetaObjectiveFunction` : `FminEvaluator` + LinearV(5) ;
- bornes par défaut du code (pas de fichier de contraintes) ; `HolePosition` en mode `PRESERVE_TAPER`.

### `optimization/constraints-files.json`
Bornes des fichiers de contraintes livrés avec WIDesigner, comparées aux bornes du code.

### `optimization/index-shift.json` et `index-shift-tuning.xml`
Cas de l'anomalie A1. **Comportement fautif du Java, conservé tel quel.** Voir plus bas.

### `optimization/whistle-optimization-test.json` et `calibration/whistle-optimization-test-calibration.json`
Reprise de `T/optimization/WhistleOptimizationTest.java` : `optimizationTest`, `roughCutTest`, `calibrationTest`. Mêmes perturbations, même niveau de souffle (4), mêmes comparaisons, avec les tolérances du test. `boreOptimizationTest` n'est pas repris (fonctions de perce, hors v1).

## Choix faits

- **Air.** « souffle » = 27 °C, 98,4 kPa, 100 %, 0,04 mol/mol (constructeur de `WhistleStudyModel`, tests Java). « ambiant » = 20 °C, 101,325 kPa, 45 %, 390 ppm (préférences par défaut de l'interface). Souffle par défaut. Ambiant seulement pour `tuning/` (question A2).
- **Niveaux de souffle.** 5 (défaut de `WhistleStudyModel`), plus 0 et 10 pour l'accord. Les reprises du test Java utilisent 4, comme le test.
- **Points fixes d'évaluation.** Dans cet ordre :
  - `initial` = `getInitialPoint()` ;
  - `f25`, `f50`, `f75` = borne basse + t × (borne haute − borne basse), t = 0,25, 0,5, 0,75, sur chaque dimension ;
  - `initialPlus5` = initial + 0,05 × (haute − basse), plafonné à la borne haute.

  Chaque point est évalué sur une fonction objectif neuve, car `setGeometryPoint` modifie l'instrument.
- **Câblage.** Reproduit l'ordre des appels de `StudyModel.initializeTuner`, `getInstrument`, `getTuning`, `optimizeInstrument`. Les sources sont citées en tête des fichiers Java.
- **Compilation.** `src/main` sans les paquets `gui`, `view` et `wizard`. Les jars JIDE servent à la compilation seulement (classes de tracé appelées par `InstrumentTuner`). L'exécution se fait sans JIDE.

## Le stub XMLUnit

`util/BindFactory.java` (l. 39 et 179) importe une constante de XMLUnit. XMLUnit n'est pas livré dans `releases/2/lib-2.6`.
La constante est recopiée dans le code compilé par javac. Elle n'est donc utile qu'à la compilation.
`tools/java-fixtures/stubs/org/custommonkey/xmlunit/XMLConstants.java` la fournit. Sa valeur est l'espace de noms standard des schémas W3C. C'est la même chaîne que dans le `BindFactory.class` du jar publié 2.6.0.
Le stub n'est jamais sur le chemin des classes à l'exécution.

Autre point : `BindFactory.getSchema` renvoie `null` en silence si le schéma manque, ce qui coupe la validation. Le programme revalide donc chaque entrée contre son XSD.

## Optimiseurs réellement utilisés

| Fonction | Optimiseur | Réglages (lus dans le code et à l'exécution) |
|---|---|---|
| HolePosition (7 var.) | BOBYQA | 15 points d'interpolation ; max 10 000 évaluations ; rayon initial = 0,1 × plus grand écart de bornes ; rayon final = 1e-8 × rayon initial (ici 0,04 m et 4e-10 m). |
| HoleSize (6 var.) | BOBYQA | 13 points ; max 45 000 ; rayon initial 0,00051 m. |
| Hole (13 var.) | BOBYQA | 27 points ; max 80 000. |
| WhistleCalibration (2 var.) | BOBYQA | 5 points ; max 10 000 ; rayon initial 0,08. |
| WindowHeight, Beta (1 var.) | Brent | `BrentOptimizer(1e-6, 1e-14)` ; max 10 000. |
| GlobalHolePosition (test roughCut) | **DIRECT** puis BOBYQA | `DIRECTCOptimizer(7e-8)`, max 60 000, valeur cible 0,001. |

Valeurs exactes par cas dans le champ `optimizer` de chaque fichier.
CMA-ES n'est déclenché par aucun cas : seulement quand une fonction de trous n'a qu'une variable.
DIRECT n'est déclenché que par la reprise de `roughCutTest` (question A5).

## Résultats du test Java

Tous les contrôles du test passent avec notre exécution :
- `optimizationTest` : rapport résiduel 0,991 (attendu 1 ± 0,05) ; normes après perturbation / norme de référence = 1,000, 1,000 et 1,002 (attendu 1 ± 0,01) ; cotes à 0,5 mm près.
- `roughCutTest` : norme finale 866,75 (attendu 866,7 ± 1) ; longueur de perce 363,64 mm (attendu 362,1 ± 3).
- `calibrationTest` : norme finale 3948,32 (attendu 3948,3 ± 1) ; hauteur de fenêtre 2,7507 mm (attendu 2,75 ± 0,01) ; beta 0,3832 (attendu 0,385 ± 0,002).

## Anomalies observées dans les sorties

1. **Do bécarre sous fmin.** SamplePVC, Do bécarre de la 2e octave, LinearV niveau 5, air souffle : la fréquence nominale prédite (2009,0 Hz) est sous le fmin prédit (2012,5 Hz).
2. **Cas D4 sans plage de jeu.** Le whistle ré aigu face à l'accord D4 (une octave plus bas) : 4 doigtés sans plage de jeu, donc des `null`. `CentDeviationEvaluator` met alors 1200 cents. Le tuner LinearV prend fLow = 293,66 Hz, la cible elle-même.
3. **Simple contre LinearV.** Sur SamplePVC (air souffle), `SimpleInstrumentTuner` prédit plus haut que LinearV niveau 5 pour tous les doigtés. L'écart va jusqu'à 79 cents.
4. **Décalage d'index (A1).** Cas dérivé de SamplePVC-tuning : fréquence du doigté 2 (F#) retirée, poids = indice + 1. Le vecteur d'erreur du Java glisse d'une case et finit par 0. Norme calculée par le Java : 155 628,2. Norme avec chaque erreur pondérée par son propre doigté (calcul fait par nous, pas par le Java) : 168 501,8.
5. **Test Java : longueur de perce comparée à elle-même.** Dans `PerturbedInstrumentOptimization.testOptimization`, `oldBoreLength` est lu dans la liste triée du nouvel instrument : le contrôle « Bore length incorrect » compare la nouvelle longueur à elle-même et passe toujours. Les fixtures donnent aussi la comparaison voulue (originale contre nouvelle). Elle passe : 265,354 mm contre 265,5 mm, tolérance 0,5.
6. **Fichier de contraintes différent du code.** `DefaultHoleConstraints.xml` met 0,7 m comme longueur de perce max. Le code met 0,6 m. Les fichiers Beta et WindowHeight sont identiques au code.
7. **Bornes atteintes.** SamplePVC, `HoleObjectiveFunction` : 5 diamètres finaux sur 6 sont à la borne haute (9,1 mm). `HoleSize` : 1 sur 6. Les bornes par défaut visent des whistles aigus (question A3).
8. **Calibration de SamplePVC.** Elle bouge à peine (norme 18 485,6 → 18 484,3) : l'instrument d'exemple semble déjà calibré. Sur Optimized-D, la calibration va de (3,3 mm ; 0,23) à (2,751 mm ; 0,383).

## Points incertains

- Unité de `gainFactor` : non établie par la lecture (notée « as stored »).
- « Souffle » reste une interprétation. Le code ne dit pas pourquoi il y a deux jeux d'air (A2).
- Un résultat d'optimisation dépend de l'implémentation de BOBYQA et de Brent dans commons-math3 3.6.1 (source absente du dépôt). Un portage TypeScript devra comparer les normes finales avec une tolérance, pas les points au bit près.
- Le nombre d'évaluations par optimisation est compté par la fonction objectif (`getNumberOfEvaluations`), pas par l'optimiseur.
- `validHoleCount` de `StudyModel` n'est pas rejoué. Les cas utilisés ont tous 6 trous des deux côtés.
- Le fichier bricks de `samplepvc-d5just` est presque redondant avec celui de `samplepvc`.
