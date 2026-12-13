# Analyse du code Java de WIDesigner (partie whistle)

État : phase 1, rédigé le 13/12/2026, complété le même jour (lecture des classes du §9). À valider avant la phase 2.
Les questions ouvertes pour l'utilisateur sont regroupées et développées dans `docs/questions.md` (numérotées A1, B1, C1, D1…).

## 1. Source analysée

- Dépôt : https://github.com/edwardkort/WWIDesigner, cloné dans `reference/WWIDesigner` (ignoré par git).
- Commit : `786ca5b35443cb3c1a14c6f4117b87345aa94d64`, « Release v2.6.0 », 7 déc. 2020, branche `master`.
  Vérifié dans `reference/WWIDesigner/.git/HEAD` (ref `master`) et `.git/shallow` (clone superficiel, même SHA).
- Date du clone : 13/12/2026.
- Racine du code, notée R : `reference/WWIDesigner/WWIDesigner/src/main/com/wwidesigner`.
- Tests, notés T : `reference/WWIDesigner/WWIDesigner/src/test/com/wwidesigner`.

Le détail des formules est dans `docs/modele.md`.

## 2. Carte des classes utiles au whistle

Une ligne par classe. « Lu » = lu en entier ; « grep » = seulement des recherches ciblées.

### Calcul acoustique
| Classe | Rôle | État |
|---|---|---|
| `R/modelling/InstrumentCalculator` | Classe abstraite : instrument, 4 calculateurs, paramètres physiques ; `calcZ`, `calcGain`, `calcReflectionCoefficient`. Convertit l'instrument en mètres à `setInstrument`. | Lu |
| `R/modelling/DefaultInstrumentCalculator` | Chaîne de matrices terminaison → embouchure ; `calcZ`, gain de boucle. | Lu |
| `R/modelling/WhistleCalculator` | Assemble les 4 calculateurs du whistle ; `predictV` (Strouhal), jamais appelé. | Lu |
| `R/geometry/calculation/MouthpieceCalculator` | Base : matrice identité pour une embouchure à nœud de débit. | Lu |
| `R/geometry/calculation/SimpleFippleMouthpieceCalculator` | Impédance empirique de la fenêtre, headspace en parallèle. | Lu |
| `R/geometry/calculation/TerminationCalculator` | Base abstraite des terminaisons. | Lu |
| `R/geometry/calculation/UnflangedEndCalculator` | Rayonnement d'un tube non bridé (Silva et al.). | Lu |
| `R/geometry/calculation/HoleCalculator` | Base abstraite des trous. | Lu |
| `R/geometry/calculation/DefaultHoleCalculator` | Trou latéral (Lefebvre et Scavone 2012), ouvert / fermé au doigt. | Lu |
| `R/geometry/calculation/BoreSectionCalculator` | Base abstraite des sections de perce. | Lu |
| `R/geometry/calculation/SimpleBoreSectionCalculator` | Délègue à `Tube.calcConeMatrix`. | Lu |
| `R/geometry/calculation/Tube` | Matrices cylindre et cône avec pertes, impédances de rayonnement. | Lu |
| `R/math/TransferMatrix` | Matrice 2x2 complexe [P,U]. | Lu |
| `R/math/StateVector` | Vecteur d'état [P,U], impédance, mise en parallèle. | Lu |
| `R/util/PhysicalParameters` | Propriétés de l'air humide (CIPM-2007 etc.). | Lu |

### Prédiction de la note jouée et évaluateurs
| Classe | Rôle | État |
|---|---|---|
| `R/modelling/InstrumentTuner` | Base des « tuners » : fréquence cible, accord prédit. | Lu |
| `R/modelling/SimpleInstrumentTuner` | Note jouée = zéro de réactance. | Lu |
| `R/modelling/LinearVInstrumentTuner` | Note jouée selon un profil linéaire de vitesse de jet (blowingLevel). Utilisé par le whistle. | Lu |
| `R/modelling/LinearXInstrumentTuner` | Variante avec profil linéaire de réactance. Non utilisé par le whistle. | Lu |
| `R/modelling/PlayingRange` | Recherche de fmax, fmin, fnom (crochets + Brent). | Lu |
| `R/modelling/EvaluatorInterface` | Interface : vecteur d'erreur par doigté. | Lu |
| `R/modelling/CentDeviationEvaluator` | Écart en cents à la fréquence nominale. Utilisé par tous les optimiseurs de trous. | Lu |
| `R/modelling/FmaxEvaluator` | Écart en cents sur fmax (calibrage hauteur de fenêtre). | Lu |
| `R/modelling/FminEvaluator` | Écart en cents sur fmin (calibrage beta). | Lu |
| `R/modelling/FminmaxEvaluator` | Écart pondéré fmax/fmin/f (calibrage whistle). | Lu |
| `R/modelling/BellNoteEvaluator` | Réactance à 1,001 x f pour la note tous trous fermés (optimiseur de longueur, non proposé au menu). | Lu |
| `R/modelling/WhistleEvaluator` | Écart en vitesse ou réactance ; jamais instancié. | Lu |

### Géométrie
| Classe | Rôle | État |
|---|---|---|
| `R/geometry/Instrument` | Instrument, conversion d'unités, construction des composants (`updateComponents`). | Lu |
| `R/geometry/Mouthpiece` (+ `Fipple`) | Embouchure ; fenêtre, canal ; beta et `gainFactor`. | Lu |
| `R/geometry/Hole` | Trou : position, diamètre, hauteur (épaisseur de paroi). | Lu |
| `R/geometry/BoreSection` | Section conique dérivée (longueur, rayons). | Lu |
| `R/geometry/BorePoint` | Point de perce (position, diamètre). | Lu |
| `R/geometry/Termination` | Extrémité basse ; `flangeDiameter` non utilisé par le whistle. | Lu |

### Notes et accord
| Classe | Rôle | État |
|---|---|---|
| `R/note/Note` | Nom, f, fmin, fmax ; `cents(f1,f2)`. | Lu |
| `R/note/Fingering` | Trous ouverts, bout ouvert, poids d'optimisation. | Lu |
| `R/note/Tuning` | Liste de doigtés ; validation. Hérite de `FingeringPattern`. | Lu |
| `R/note/FingeringPattern` | name, comment, numberOfHoles, liste de doigtés ; `hasMinMax`, `hasClosableEnd`, `hasWeights`. Le constructeur de copie passe par `new Fingering(old)` (voir §8, point 10). | Lu |

### Optimisation
| Classe | Rôle | État |
|---|---|---|
| `R/optimization/BaseObjectiveFunction` | Vecteur d'erreur → somme pondérée des carrés ; bornes ; réglages des optimiseurs. | Lu |
| `R/optimization/MergedObjectiveFunction` | Concatène plusieurs fonctions objectif. | Lu |
| `R/optimization/HoleSizeObjectiveFunction` | Variables : diamètres des trous. | Lu |
| `R/optimization/HolePositionObjectiveFunction` | Variables : longueur de perce + écarts entre trous. | Lu |
| `R/optimization/HoleObjectiveFunction` | Position + diamètre (fusion des deux précédentes). | Lu |
| `R/optimization/ObjectiveFunctionOptimizer` | Choix et lancement de l'optimiseur (BOBYQA, Brent, CMA-ES, DIRECT, multistart). | Lu |
| `R/optimization/Constraint`, `Constraints` | Bornes nommées, par catégorie. | Lu |
| `R/optimization/HoleGroups` | Groupes de trous à espacement égal ; non utilisé par les optimiseurs du whistle. | Lu |
| `R/optimization/multistart/AbstractRangeProcessor`, `RandomRangeProcessor`, `GridRangeProcessor` | Points de départ multiples. Non activés pour le whistle (code commenté). | Lu |
| `R/math/DIRECTOptimizer` (1249 lignes), `DIRECT1Optimizer` (145), `DIRECTCOptimizer` (463), `DIRECT_L_Optimizer` (131) | Optimiseur global DIRECT (traduction Java du code C de S. G. Johnson, NLopt) et variantes. Hiérarchie : `DIRECTCOptimizer` → `DIRECT1Optimizer` → `DIRECTOptimizer` → `MultivariateOptimizer` (commons-math3). `DIRECTCOptimizer` sert aux optimiseurs « Global » (`ObjectiveFunctionOptimizer` l. 199). Paramètres : voir `modele.md` §8.4. | Structure et paramètres lus |
| `R/optimization/BoreLengthAdjuster`, `BoreLengthAdjustmentInterface`, `BoreLengthAdjusterPreserveTaper`, `BoreLengthAdjusterMoveBottom` (+ `PreserveBell`, `PreserveBore`) | Ajuste la perce quand la longueur totale change. Voir `modele.md` §8.2. | Lu (les deux modes du whistle) ; `PreserveBell` et `PreserveBore` non lus (inutilisés par le whistle) |
| `R/optimization/BasicTaperObjectiveFunction` | Perce à 2 sections : rapport longueur de tête, rapport de diamètre du pied. | Lu |
| `R/optimization/HoleAndTaperObjectiveFunction`, `HoleAndBoreDiameterFromTop…`, `HoleAndBoreDiameterFromBottom…`, `HoleAndBoreSpacingFromTop…` | Fusions (trous + perce). | Lu |
| `R/optimization/BoreDiameterFromTopObjectiveFunction`, `BoreDiameterFromBottomObjectiveFunction`, `BoreSpacingFromTopObjectiveFunction` | Rapports de diamètres ou écarts entre points de perce. | Lu |
| `R/optimization/Global*ObjectiveFunction` (5 utiles au whistle) | Même variables que la version locale ; optimiseur DIRECT ; budget différent. | Lu |
| `R/gui/StudyModel`, `R/gui/OptimizationPreferences`, `R/gui/StudyView` (l. 150-175, 560-575) | Préférences appliquées au modèle d'étude ; choix de l'optimiseur. | Lu (parties utiles) |

### Calibration
| Classe | Rôle | État |
|---|---|---|
| `R/optimization/WhistleCalibrationObjectiveFunction` | Variables : hauteur de fenêtre, beta. | Lu |
| `R/optimization/WindowHeightObjectiveFunction` | Variable : hauteur de fenêtre. | Lu |
| `R/optimization/BetaObjectiveFunction` | Variable : beta. | Lu |

### XML
| Fichier | Rôle | État |
|---|---|---|
| `R/geometry/bind/Instrument.xsd` | Schéma Instrument. | Lu |
| `R/note/bind/Tuning.xsd` | Schéma Tuning (et Scale, Temperament…). | Lu |
| `R/optimization/bind/Constraints.xsd` | Schéma Constraints. | Lu |
| `R/*/bind/*.java`, `R/util/BindFactory`, `src/main/dozerBeanMapping.xml` | Classes JAXB générées (champs simples, sans conversion d'unités) ; `BindFactory` valide le XML contre le XSD (l. 100-120) puis copie vers le modèle par Dozer (l. 158-172). `dozerBeanMapping.xml` ne contient que la configuration (arrêt sur erreur, mappage par nom de champ) : aucun convertisseur. `geometry/bind/Mouthpiece` n'a pas de champ `gainFactor` : il est recalculé par les setters du modèle. | Lu (Mouthpiece, Instrument, BindFactory, OptimizationBindFactory, mappage) ; autres classes bind vérifiées par grep |

### Utilitaires
| Classe | Rôle | État |
|---|---|---|
| `R/util/Constants` | Unités de longueur, cents, constantes. | Lu |
| `R/util/SimplePhysicalParameters` | Modèle d'air simplifié, réservé au NAF (`DefaultFippleMouthpieceCalculator`). Pas utile au whistle. | Lu |
| `R/util/SortedPositionList` | Liste triée par position ; tri complet à chaque ajout ; comparateur incohérent sur positions égales (voir §8, point 14). | Lu |
| `R/geometry/Key`, `PositionInterface`, `ComponentInterface`, `R/optimization/HoleGroup` | Conteneurs et interfaces simples (clé : 6 dimensions ; position : nom + position ; composant : interface vide ; groupe : liste d'indices de trous). | Lu |

## 3. Câblage effectif du whistle (`R/gui/WhistleStudyModel.java`)

- Calculateur : `new WhistleCalculator()` (l. 251-257), donc `SimpleFippleMouthpieceCalculator`, `UnflangedEndCalculator`, `DefaultHoleCalculator()` (holeSizeMult 1.0, fingerAdjustment 0.010 m), `SimpleBoreSectionCalculator` (`WhistleCalculator` l. 49-54).
- Tuner : `new LinearVInstrumentTuner(blowingLevel)` (l. 260-265). blowingLevel = 5 par défaut (l. 140), ou la préférence `BLOWING_LEVEL_OPT` (l. 240-241). **Point (d) confirmé.**
- Paramètres physiques fixés par le constructeur : 27 °C, 98,4 kPa, 100 % HR, xCO2 = 0,04 mol/mol (l. 150-151). **Tranché par la lecture : dans l'interface, ce sont toujours les préférences qui s'appliquent.** `StudyView` crée le modèle d'étude puis appelle aussitôt `study.setPreferences(myPreferences)` (`R/gui/StudyView.java` l. 155-160 ; le whistle est la branche par défaut, l. 567-571). `OptimizationPreferences` refait `setStudyModel` puis `setPreferences` à chaque validation (l. 287-303). `StudyModel.setPreferences` appelle `params.setProperties(T, p, HR, ppm·1e-6)` (`R/gui/StudyModel.java` l. 1182-1199). Valeurs par défaut des préférences : 20 °C, 101,325 kPa, 45 %, 390 ppm (`OptimizationPreferences` l. 56-59). Les valeurs du constructeur ne servent donc qu'hors interface : les tests Java les réimposent (`WhistleOptimizationTest` l. 35, 69, 106, 128 : 27 / 98,4 / 100 / 0,040). Lecture probable, non écrite dans le code : 27 °C, 100 % HR et 4 % de CO2 décrivent l'air soufflé dans l'instrument, pas l'air ambiant. Voir `docs/questions.md` A2.
- `setPreferences` règle aussi l'optimiseur préféré : « DIRECT » impose DIRECT à toute fonction objectif non univariée (`StudyModel` l. 1201-1217, 931-937). Le multistart (`NUMBER_OF_STARTS`, défaut 30, `OptimizationPreferences` l. 71-72) n'est lu que par `NafStudyModel` : rien pour le whistle.
- Évaluateurs, par fonction objectif (l. 320-765) :
  - Calibrage : `WhistleCalibrationObjectiveFunction` + `FminmaxEvaluator` ; `WindowHeightObjectiveFunction` + `FmaxEvaluator` ; `BetaObjectiveFunction` + `FminEvaluator`.
  - Tous les optimiseurs de trous et de perce : `CentDeviationEvaluator(calculator, LinearVInstrumentTuner)`. **Point (d) confirmé.**
  - `LengthObjectiveFunction` + `BellNoteEvaluator` : prévu dans le `switch` mais retiré du menu (l. 167-169 commentées).
- Optimiseurs proposés au menu (`addSub`) : « 1. Whistle Calibrator », « 2. Hole Size », « 3. Hole Spacing », « 4. Hole Size+Spacing », « 5. Taper », « 5.1 Hole and Taper », « 6. Upper Bore Diameter », « 6.1 Hole and Upper Bore Diameter », « 7. Lower Bore Diameter », « 7.1 Hole and Lower Bore Diameter », « 8. Upper Bore Spacing », « 8.1 Hole and Upper Bore Spacing », « A. Hole Spacing Global », « B. Hole Size+Spacing Global », « C. Hole and Taper Global », « D. Hole and Lower Bore Diameter Global » (l. 155-227).
  - « 1.1 Window Height Calibrator » et « 1.2 Beta Calibrator » sont seulement déclarés dans la table nom → classe (l. 161-166), sans `addSub` : accessibles seulement en chargeant un fichier de contraintes.
- Bornes par défaut (mètres) : longueur de perce 0,200–0,600 (l. 120-121) ; diamètre de trou 0,0040–0,0091 (l. 124-126) ; écart entre trous 0,012–0,040, dernier trou → bout 0,012–0,200, écart « entre les mains » jusqu'à 0,100 si au moins 5 trous (l. 410-422, 454-473) ; hauteur de fenêtre 0,0001–0,020 ; beta 0,2–1,0 (l. 334-352). Un fichier de contraintes de même dimension remplace ces bornes (l. 774-793).
- Bornes de perce par défaut (sans dimension, rapports) : `BasicTaper` [0,01–0,5] × [0,3–2,0] (l. 483-484) ; `HoleAndTaper` : longueur de tête 0,1–0,5, rapport du pied 0,3–1,1 (l. 523-527) ; `BoreDiameterFromTop` 0,5–1,0, premier rapport ≥ 0,999 (l. 538-542) ; `BoreDiameterFromBottom` 0,5–1,0 (l. 553-556).
- Bornes stockées et utilisées en mètres (DIMENSIONAL) ; la conversion `Constraint.convertBound` ne sert qu'à l'affichage et à la saisie dans `R/optimization/view/ConstraintsPanel.java` (l. 278, 289, 318-320). Tranché par la lecture.
- Ces bornes par défaut visent des whistles aigus. Pour des low whistles, le diamètre max et l'écart max entre trous peuvent être trop serrés : voir `docs/questions.md` A3.
- Ajustement de la perce quand la longueur change : `PRESERVE_TAPER` pour « Hole Spacing », « Hole Size+Spacing » et leur version Global B ; `MOVE_BOTTOM` pour « A. Hole Spacing Global » (l. 400-408, 445-447) et pour les fusions `HoleAndTaper` et `HoleAndBoreDiameterFromBottom` (constructeurs, l. 32-33 et l. 67-68 de ces classes). Les deux modes donnent des perces différentes pour la même longueur.

## 4. Dépendances externes et remplacement en TypeScript

Sources : `WWIDesigner/WIDesigner.MF` (Class-Path), `WWIDesigner/.classpath`, `WWIDesigner/.settings/org.eclipse.jdt.core.prefs` (compliance 1.8).

| Dépendance | Version (manifeste) | Usage pour le whistle | En TypeScript |
|---|---|---|---|
| Java | 1.8 | — | — |
| commons-math3 | 3.6.1 | `Complex`, `FastMath`, `BrentSolver`, `BrentOptimizer`, `BOBYQAOptimizer`, `CMAESOptimizer`, `SimplexOptimizer`, `PowellOptimizer`, `MersenneTwister`, exceptions | Classe `Complex` maison ; portage de Brent (solveur et optimiseur) et de BOBYQA ; CMA-ES seulement si un cas à 1 variable est retenu. Le dépôt ne contient que les `.jar` (`releases/2/lib-2.6/commons-math3-3.6.1.jar`, versions 3.2 et 3.5 dans les anciens dossiers), pas le source ni le texte de licence en clair. `about.html` (l. 13-15) crédite l'Apache Software Foundation sans nommer la licence. [INCERTAIN] Voir `docs/questions.md` C1. |
| JAXB (jaxb-api, jaxb-runtime, istack, javax.activation) | sans version dans le manifeste | Lecture/écriture XML | `DOMParser` / sérialiseur maison guidé par les 3 XSD. |
| Dozer | 5.3.2 | Copie classes JAXB → modèle | Inutile : mappage direct. |
| commons-beanutils 1.8.3, commons-lang 2.6, commons-logging 1.1.1, slf4j 1.6.6 | idem | Dépendances de Dozer / journalisation | Inutile. |
| JIDE (charts, grids, jdaf, dialogs…), batik-awt-util, jlfgr | sans version | Interface graphique (commerciale pour JIDE) | Non repris (Svelte). `WhistleStudyModel` et les tests d'optimisation Java en dépendent (voir §5 et §7). |
| JUnit 4, XMLUnit | `.classpath` | Tests | Vitest ou équivalent. |

`DIRECTOptimizer` est du code du projet (pas une dépendance) ; il étend des classes de commons-math3.

## 5. Licence

- `WWIDesigner/License-gpl-3.0.txt` présent.
- En-tête « GPL v3 ou ultérieure », Copyright (C) 2014 Edward Kort, Antoine Lefebvre, Burton Patkau, dans : `WhistleCalculator`, `DefaultInstrumentCalculator`, `InstrumentCalculator`, `InstrumentTuner`, `SimpleInstrumentTuner`, `LinearVInstrumentTuner`, `LinearXInstrumentTuner`, `PlayingRange`, `CentDeviationEvaluator`, `WhistleEvaluator`, `FmaxEvaluator`, `FminEvaluator`, `FminmaxEvaluator`, `EvaluatorInterface`, `SimpleFippleMouthpieceCalculator`, `DefaultHoleCalculator`, `Tube`, `TransferMatrix`, `StateVector`, `PhysicalParameters`, `SimplePhysicalParameters`, `Constants`, `Instrument`, `Mouthpiece`, `Tuning`, `BaseObjectiveFunction`, `ObjectiveFunctionOptimizer`, `WhistleCalibrationObjectiveFunction`, `HolePositionObjectiveFunction`, `WhistleStudyModel`, `DIRECT*` (2016 pour `DIRECTCOptimizer`).
- `DIRECTOptimizer` : en plus du GPL, reprend la notice MIT du code original (Copyright 2007-2014 Massachusetts Institute of Technology, S. G. Johnson). À conserver si porté.
- Fichiers **sans en-tête de licence** (seulement `@author` ou rien) : `BellNoteEvaluator`, `MouthpieceCalculator`, `TerminationCalculator`, `UnflangedEndCalculator`, `HoleCalculator`, `BoreSectionCalculator`, `SimpleBoreSectionCalculator`, `Hole`, `BoreSection`, `BorePoint`, `Termination`, `Note`, `Fingering`, `MergedObjectiveFunction`, `Constraint`, `Constraints`, `HoleGroups`, `HoleObjectiveFunction`, `HoleSizeObjectiveFunction`, `WindowHeightObjectiveFunction`, `BetaObjectiveFunction`, `multistart/*`, et parmi les classes lues ensuite : `BoreLengthAdjuster*`, `BoreLengthAdjustmentInterface`, `BasicTaperObjectiveFunction`, `HoleAndTaperObjectiveFunction`, `HoleAndBoreSpacingFromTopObjectiveFunction`, `SortedPositionList`, `Key`, `PositionInterface`, `ComponentInterface`, `HoleGroup`, `OptimizationPreferences`.
- Indice en faveur de la GPL pour ces fichiers : la boîte « À propos » déclare tout le programme sous GPL v3 ou ultérieure, Copyright (C) 2020 Edward Kort, Antoine Lefebvre, Burton Patkau (`R/gui/images/about.html` l. 5-12). Le code ne dit rien de plus fichier par fichier [INCERTAIN résiduel] ; garder les `@author` dans les fichiers portés. Voir `docs/questions.md` C2.
- Exemples XML : sans en-tête ; même indice, même réserve [INCERTAIN]. Voir `docs/questions.md` C3.
- `T/optimization/WhistleOptimizationTest.java` contient une clé de licence JIDE en clair : ne pas la recopier.

## 6. Exemples XML whistle utilisables pour les fixtures

Unités : `lengthType` = mm dans tous les exemples listés ; `mouthpiece/position` = 0 (biseau), donc les positions de trous sont mesurées depuis le biseau.

| Fichier | Contenu |
|---|---|
| `WWIDesigner/releases/2/WhistleStudy/instruments/SamplePVC-Whistle.xml` | Whistle PVC ré aigu, 6 trous, windowHeight et windwayHeight, beta. |
| `WWIDesigner/releases/2/WhistleStudy/tunings/SamplePVC-tuning.xml` | Accord cible + fmin/fmax mesurés : bon cas de calibrage. |
| `WWIDesigner/releases/2/WhistleStudy/instruments/FeadogMk1.xml` | Whistle du commerce, 6 trous. |
| `WWIDesigner/releases/2/WhistleStudy/tunings/FeadogMk1-tuning.xml` | Avec fmin/fmax. |
| `WWIDesigner/releases/2/WhistleStudy/tunings/D4-Just.xml`, `D5-Just.xml`, `D5-Equal.xml`, `A4-*.xml`, `Bb4-Just.xml` | Accords cibles. D4 = ré grave. |
| `WWIDesigner/releases/2/WhistleStudy/tunings/BellNoteTuning-6hole.xml`, `BellNoteTuning-0hole.xml` | Pour l'optimiseur de longueur. |
| `WWIDesigner/releases/2/WhistleStudy/fingerings/diatonic_whistle_fingering.xml` | Doigtés seuls. |
| `T/optimization/example/Optimized-D-Whistle.xml` + `Optimized-D-tuning.xml` | Couple utilisé par `WhistleOptimizationTest`. |
| `T/optimization/example/A4-Just-Tuning.xml` | Accord « éloigné » du test roughCut. |
| `T/optimization/example/BP7.xml` + `BP7-tuning.xml` | Instrument à fipple utilisé par les tests d'impédance [contenu non lu]. |

Aucun exemple de low whistle (instrument) dans le dépôt. `releases/1/WhistleStudy` contient une version plus ancienne des mêmes fichiers.

## 7. Tests Java utiles pour la phase 2

| Test | Intérêt | État |
|---|---|---|
| `T/optimization/WhistleOptimizationTest.java` | Optimisation trous, taille, calibrage, perce ; normes finales attendues (assertions). | Lu |
| `T/optimization/PerturbedInstrumentOptimization.java` | Base du précédent (perturbation). | Non lu |
| `T/modelling/InstrumentImpedanceTest.java` | `WhistleCalculator(instrument, params)` sur BP7 : impédance. | grep |
| `T/modelling/TaborPipeTuningTest.java` | Tuner + `WhistleCalculator` sur `T/modelling/example/TaborPipe.xml`. | grep |
| `T/modelling/PrintTuningReports.java` | Rapports d'accord BP7 / BP8 avec `WhistleCalculator`. | grep |
| `T/modelling/CompatibilityTest.java` | `isCompatible`. | grep |
| `T/util/PhysicalParametersTest.java` | Propriétés de l'air. | Non lu |
| `T/geometry/UpdateComponentTest.java` | Construction des composants. | Non lu |
| `T/math/Direct*Test.java`, `StandardOptimizerTest.java` | Optimiseurs sur fonctions test. | Non lu |
| `T/optimization/ConstraintsTest.java`, `T/optimization/bind/ConstraintsMappingTest.java`, `T/note/bind/TuningTest.java` | XML. | Non lu |

Pour produire des fixtures, le plus simple semble un petit programme Java qui appelle directement `WhistleCalculator`, `PlayingRange` et `LinearVInstrumentTuner`, sans passer par `WhistleStudyModel` (qui tire JIDE). Décision à valider en phase 2.

## 8. Anomalies relevées

1. **(a) confirmé.** `CentDeviationEvaluator.calculateErrorVector` n'incrémente l'index que si la note a une fréquence nominale (`R/modelling/CentDeviationEvaluator.java` l. 70-87). Une fingering sans `frequency` décale toutes les erreurs suivantes vers le début et laisse des zéros en fin de tableau. Or `BaseObjectiveFunction.calcNorm` applique le poids de la fingering `i` à l'erreur `i` (`R/optimization/BaseObjectiveFunction.java` l. 215-223) : poids mal appariés. Même motif dans `FminmaxEvaluator` (l. 87-139), mais seulement pour une fingering sans note.
2. **(b) confirmé.** `WhistleEvaluator` n'est instancié nulle part et `WhistleCalculator.predictV` n'est appelé nulle part (recherche dans `src/main` et `src/test`).
3. **(c) confirmé et tranché.** `WhistleOptimizationTest` (l. 19) référence `Optimized-D-Tuning.xml` ; le fichier présent est `Optimized-D-tuning.xml`. Le chargement passe par `BindFactory.getPathFromName`, qui appelle `ClassLoader.getSystemResource(nom)` (`R/util/BindFactory.java` l. 188-204) : la recherche est sensible à la casse sur un système de fichiers Linux. Le test échoue donc sous Linux (ressource introuvable) ; il passe sous Windows, insensible à la casse. Cohérent avec un développement sous Windows (le `.jardesc` du dépôt est encodé WINDOWS-1252).
4. **(e) confirmé.** Strouhal 0.26 / -0.037 : `WhistleCalculator` l. 34-35 et, en dur, `LinearVInstrumentTuner` l. 145 et l. 170. Fipple 4.30, 2.87 (l. 128) et 0.0184 (l. 140) dans `SimpleFippleMouthpieceCalculator`.
5. Bornes du Strouhal différentes : `WhistleCalculator.predictV` borne à [0.01, 0.50] (l. 36-38, 108-115) ; `LinearVInstrumentTuner.velocity` borne à [0.13, 0.75] (l. 150-157).
6. Commentaire périmé dans `LinearVInstrumentTuner` : « Default fractions are the average of Hi and Lo » (l. 59) alors que les valeurs viennent des tables `BottomFractions` / `TopFractions` (l. 64-67, 111, 129).
7. Beta n'intervient que dans `gainFactor` (`R/geometry/Mouthpiece.java` l. 94-129), donc seulement dans le gain de boucle, donc seulement dans fmin. Sans `windwayHeight`, `gainFactor` est nul, le gain vaut 1 (`DefaultInstrumentCalculator` l. 147-151) et beta n'a aucun effet.
8. `ObjectiveFunctionOptimizer.doSingleStart`, branche Brent : repart de `startPoint` et non de `nextStart` (l. 377-379). Le multistart à une variable relance toujours le même point. Sans effet pour le whistle (multistart désactivé).
9. Branche DIRECT : le message « Second-stage optimizer found optimum » s'affiche quand le second étage n'est pas retenu (l. 210-216). Cosmétique.
10. `Fingering(Fingering)` ne copie pas `optimizationWeight` (`R/note/Fingering.java` l. 42-54).
11. Champs lus dans le XML mais ignorés par le calcul whistle : `fippleFactor` (le XSD le dit), `windwayLength`, `innerCurvatureRadius`, `termination/flangeDiameter` (aucun usage dans les classes du whistle, vérifié par grep).
12. `SimpleFippleMouthpieceCalculator` : la Javadoc de classe parle d'un tube bridé ; le calcul utilisé est le modèle empirique `calcZ` ; `calcZ_old` et `calcHeadspace_compliance` ne sont pas appelés.
13. `StateVector(Z)` divise P et U par (1+Z), Z en kg/(m⁴·s) : addition non homogène, sans effet sur le rapport P/U (`R/math/StateVector.java` l. 75-77).
14. `SortedPositionList` : le comparateur renvoie 1 quand deux positions sont égales, dans les deux sens (`R/util/SortedPositionList.java` l. 85-98 ; commentaire « Honor order »). Ce comparateur viole le contrat de `Comparator` ; l'ordre final de deux éléments à la même position dépend de l'algorithme de tri de Java. Cas rare (deux trous ou points à la même position).
15. `FingeringPattern` (constructeur de copie, l. 39-52) passe par `new Fingering(old)` : le poids d'optimisation est perdu à la copie (suite du point 10). Seul appelant dans `src` : l'assistant de création d'accord (`R/note/wizard/TuningPage.java` l. 414). Aucun effet sur le calcul ni l'optimisation ; à ne pas reproduire.
16. `BoreLengthAdjusterPreserveTaper` et `MoveBottom` tassent vers le haut les points de perce situés sous la nouvelle fin, par pas de 0,00001 m, et ne les remettent jamais en place si la perce rallonge ensuite (commentaire l. 50-54 de `PreserveTaper`). Pendant une optimisation, la perce peut donc garder des points serrés en bas. Voir `docs/questions.md` D3.
17. `BoreDiameterFromBottom/TopObjectiveFunction` : `getGeometryPoint` remplace un diamètre de référence < 0,000001 m par 0,000001 ; `setGeometryPoint` ne le fait pas (`BoreDiameterFromTopObjectiveFunction.java` l. 223-226 contre l. 240-245). Sans effet pour une perce réelle.

## 9. Ce qui a été lu en second passage, et ce qui reste non lu

Lu en second passage (13/12/2026), avec les constats reportés dans ce document et dans `modele.md` :
- `BoreLengthAdjuster*` (modes `PRESERVE_TAPER` et `MOVE_BOTTOM`, ceux du whistle) ; `BorePoint.getInterpolatedExtrapolatedBoreDiameter` (l. 105-169).
- Fonctions objectif de perce et « Global* » utiles au whistle (§2, tableau Optimisation).
- `HoleGroup`, `SortedPositionList`, `ComponentInterface`, `PositionInterface`, `FingeringPattern`, `Key`, `LengthType`.
- `BindFactory`, `OptimizationBindFactory`, `geometry/bind/Mouthpiece`, `geometry/bind/Instrument`, `dozerBeanMapping.xml` ; autres `bind/*.java` par grep (aucune conversion).
- `StudyModel` (parties utiles), `OptimizationPreferences`, `StudyView` (création du modèle d'étude), `ConstraintsPanel` (conversion des bornes).
- `DIRECT*Optimizer` : structure, constructeurs, critères d'arrêt, constantes. L'algorithme de division n'est pas détaillé.

Reste non lu, et pourquoi :
- Source de commons-math3 : absent du dépôt (seulement des `.jar`). Consigne : ne pas le chercher ailleurs en phase 1. Conséquence : précisions par défaut de `BrentSolver`, détail de `BOBYQAOptimizer` et `CMAESOptimizer` non documentés ici. Voir `docs/questions.md` B2 et C1.
- Historique git : le clone est superficiel (`.git/shallow`, un seul commit) ; l'origine des constantes empiriques ne peut pas y être cherchée. Voir `docs/questions.md` D1.
- `BoreLengthAdjusterPreserveBell`, `PreserveBore` : non utilisés par le whistle.
- `TuningComparisonTable`, `PlotPlayingRanges` : affichage seulement (grep : écart en cents par `Note.cents`, `TuningComparisonTable` l. 235, 261, 288).
- Tests non lus du §7 ; fonctions objectif de calibrage de `src/test` (`FippleFactor*`, elles visent `fippleFactor`, `fingerAdj` et `holeSizeMult`, pas les constantes de la fenêtre).
- `reference/WWIDesigner/trash`, `NafSampleFiles.zip` (hors périmètre, consigne).

## 10. Proposition d'ordre de portage (une tâche = une classe)

Critère commun : sortie comparée à une fixture Java.

1. `Complex` (remplace commons-math3 `Complex` : +, −, ×, ÷, abs, sin, cos, sinh, cosh).
2. `Constants` (types de longueur, `Note.cents`).
3. `PhysicalParameters`.
4. `StateVector`.
5. `TransferMatrix`.
6. `Tube`.
7. `SimpleBoreSectionCalculator`.
8. `DefaultHoleCalculator`.
9. `UnflangedEndCalculator`.
10. `BorePoint`, `Hole`, `Termination`, `BoreSection` (simples conteneurs, une seule tâche).
11. `Mouthpiece` (+ `Fipple`, `gainFactor`).
12. `Instrument` (`convertToMetres`, `updateComponents`).
13. `SimpleFippleMouthpieceCalculator`.
14. `Note`, `Fingering`, `Tuning`.
15. `DefaultInstrumentCalculator` + `WhistleCalculator` (`calcZ`, `calcGain`).
16. Lecteur XML Instrument + Tuning.
17. `BrentSolver` (portage commons-math3).
18. `BrentOptimizer` (portage commons-math3).
19. `PlayingRange`.
20. `SimpleInstrumentTuner`.
21. `LinearVInstrumentTuner`.
22. `CentDeviationEvaluator`.
23. `FmaxEvaluator`, `FminEvaluator`, `FminmaxEvaluator`.
24. `Constraint`, `Constraints`.
25. `BaseObjectiveFunction`.
26. `HoleSizeObjectiveFunction`.
27. `BoreLengthAdjuster` (modes `PRESERVE_TAPER` et `MOVE_BOTTOM`) + `BorePoint.getInterpolatedExtrapolatedBoreDiameter`.
28. `HolePositionObjectiveFunction`.
29. `MergedObjectiveFunction` + `HoleObjectiveFunction`.
30. `BOBYQAOptimizer` (portage commons-math3).
31. `ObjectiveFunctionOptimizer` (branches BOBYQA et Brent).
32. `WindowHeightObjectiveFunction`, `BetaObjectiveFunction`, `WhistleCalibrationObjectiveFunction`.
33. Optionnel : CMA-ES (cas à une seule variable), `DIRECTCOptimizer` (optimiseurs « Global »), lecteur XML Constraints.

## 11. Décisions à faire valider

Les six décisions de la première version de ce document sont développées dans `docs/questions.md` (contexte, code, options, recommandation) :

1. Anomalie (a), décalage d'index : `questions.md` A1.
2. Paramètres physiques par défaut : `questions.md` A2 (la lecture a établi que l'interface Java applique les préférences).
3. Bornes par défaut pour les low whistles : `questions.md` A3.
4. Portage de BOBYQA : `questions.md` A4 (et C1 pour la licence).
5. Optimiseurs globaux DIRECT et CMA-ES : `questions.md` A5.
6. Fixtures par un programme Java autonome sans JIDE : `questions.md` B1.

Les autres questions (B, C, D) sont aussi dans `docs/questions.md`.
