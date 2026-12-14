# Questions ouvertes pour l'utilisateur

État : phase 1, 13/12/2026. Ce document s'adresse à quelqu'un qui ne connaît pas le code Java.
Il complète `docs/analyse-java.md` (carte du code, anomalies) et `docs/modele.md` (formules).

Conventions :
- R = `reference/WWIDesigner/WWIDesigner/src/main/com/wwidesigner`. T = même chemin sous `src/test`.
- « Fixture » = résultat produit par le Java, qui sert de référence aux tests TypeScript.
- « Cents » = centième de demi-ton. 100 cents = un demi-ton.

Classement :
- A. Décisions de produit (7 questions).
- B. Questions que l'exécution du Java, en phase 2, tranchera (4 questions).
- C. Licence (4 questions).
- D. Le reste (4 questions).

Les six décisions de la première version d'`analyse-java.md` (§11) sont A1, A2, A3, A4, A5 et B1.

---

## A. Décisions de produit

### A1. Que faire de l'anomalie du décalage d'index dans le calcul de l'erreur ?

**Contexte.** Pour optimiser une flûte, le programme compare, note par note, la note prédite et la note visée. Il obtient un écart en cents par doigté. Chaque doigté a un poids (importance). Le score final est la somme des écarts au carré, multipliés par leur poids. L'optimiseur cherche les cotes qui minimisent ce score.

**Ce que dit le code.**
- `R/modelling/CentDeviationEvaluator.java` l. 70-87 : l'écart n'est rangé dans le tableau que si la note a une fréquence visée. L'index n'avance pas sinon.
- `R/optimization/BaseObjectiveFunction.java` l. 215-223 : le poids du doigté i est appliqué à la case i.
- Conséquence : si un doigté n'a pas de fréquence visée (par exemple seulement fmin ou fmax mesurés), les écarts suivants glissent d'une case. Ils reçoivent le poids du doigté précédent. Les dernières cases restent à zéro.
- Même motif, plus rare, dans `R/modelling/FminmaxEvaluator.java` l. 87-139.

**Pourquoi la lecture ne suffit pas.** Le code est clair : c'est un défaut. La question est de savoir si on le reproduit.

**Options.**
1. Reproduire le défaut. Identité totale avec les fixtures Java, même dans ce cas. Effort nul. Résultats faux quand des poids différents sont utilisés avec des doigtés sans fréquence visée.
2. Corriger (chaque écart garde la case de son doigté). Identité avec Java dans tous les cas usuels (tous les doigtés ont une fréquence visée). Écart avec Java seulement dans le cas fautif, à documenter. Effort minime.
3. Corriger, et refuser à la saisie un doigté sans fréquence visée quand on optimise. Plus simple pour l'utilisateur. Même identité que l'option 2.

**Recommandation.** Option 2. Ajouter une fixture Java du cas fautif, marquée « écart volontaire », pour prouver que l'écart est bien celui attendu.

**Pour trancher.** Votre choix. Aucune mesure nécessaire.

**Décision du 14/12/2026.** Option 2 : corriger. Chaque écart garde la case de son doigté ; un doigté sans fréquence visée vaut 0. Même correction dans `FminmaxEvaluator`. La fixture `optimization/index-shift.json` reste la sortie fautive du Java : le test vérifie l'écart attendu (norme 168 501,8 au lieu de 155 628,2). En usage normal (fréquences déduites de la tonalité), aucun écart avec le Java.

### A2. Quels paramètres de l'air par défaut ?

**Contexte.** La vitesse du son dépend de la température, de la pression, de l'humidité et du CO2 de l'air dans le tube. Elle fixe la hauteur de toutes les notes. Un mauvais réglage décale tout l'accord prédit.

**Ce que dit le code.**
- Le modèle d'étude du whistle crée l'air à 27 °C, 98,4 kPa, 100 % d'humidité, 0,04 mol/mol de CO2 (`R/gui/WhistleStudyModel.java` l. 150-151).
- Mais l'interface Java remplace toujours ces valeurs par les préférences, juste après la création (`R/gui/StudyView.java` l. 155-160 ; `R/gui/StudyModel.java` l. 1182-1199).
- Préférences par défaut : 20 °C, 101,325 kPa, 45 %, 390 ppm de CO2 (`R/gui/OptimizationPreferences.java` l. 56-59).
- Les tests Java réimposent 27 °C / 98,4 kPa / 100 % / 0,040 (`T/optimization/WhistleOptimizationTest.java` l. 35, 69, 106, 128).
- Le CO2 entre dans la masse molaire de l'air (`R/util/PhysicalParameters.java` l. 143), donc dans la vitesse du son (l. 196).

**Pourquoi la lecture ne suffit pas.** Le code ne dit pas pourquoi il y a deux jeux. Lecture probable, non écrite : 27 °C, 100 % et 4 % de CO2 décrivent le souffle du joueur dans le tube ; les préférences décrivent l'air ambiant. L'écart sur les notes prédites n'est pas chiffré dans le code.

**Options.**
1. Souffle (27 / 98,4 / 100 / 0,04). Identité directe avec les tests Java. Plus réaliste pour un instrument joué, si l'interprétation est juste.
2. Ambiant (20 / 101,325 / 45 / 390 ppm). Identité avec l'interface Java par défaut.
3. Souffle par défaut, réglable dans l'interface, avec une explication courte. Les fixtures précisent toujours l'air utilisé.

**Recommandation.** Option 3. Les fixtures sont produites hors interface, donc avec un air explicite : l'identité ne dépend pas de ce choix.

**Pour trancher.** En phase 2, mesurer l'écart en cents entre les deux jeux sur un exemple. Puis votre choix.

**Appliqué le 14/12/2026 (phase 5, tâche 6), confirmé par l'utilisateur le 14/12/2026.** Option 3 : air soufflé par défaut, réglable, bouton « air ambiant » (préférences WIDesigner). Voir `docs/taches/phase5-saisie.md`.

**Mise à jour phase 2 (13/12/2026).** Mesuré sur SamplePVC (LinearV, niveau 5) : en air ambiant, les notes prédites sont plus basses de 11,4 cents en moyenne (11,36 à 11,73). Célérité 346,07 m/s (souffle) contre 343,79 m/s (ambiant).

### A3. Quelles limites par défaut pour un low whistle ?

**Contexte.** L'optimiseur ne cherche les cotes qu'entre des bornes : diamètre des trous, écart entre trous, longueur. Des bornes trop serrées empêchent de trouver une bonne flûte. Des bornes trop larges donnent des trous impossibles à couvrir avec les doigts.

**Ce que dit le code.** Bornes par défaut du whistle, en mètres (`R/gui/WhistleStudyModel.java`) :
- longueur de perce 0,200–0,600 (l. 120-121) ;
- diamètre de trou 0,0040–0,0091 (l. 124-126) ;
- écart entre trous 0,012–0,040 ; dernier trou → bout 0,012–0,200 ; écart « entre les mains » jusqu'à 0,100 si au moins 5 trous (l. 410-422, 454-473).

**Pourquoi la lecture ne suffit pas.** Ces valeurs visent visiblement des whistles aigus. Le code ne contient aucun low whistle (`analyse-java.md` §6). Les bonnes valeurs dépendent de la taille des mains et du savoir-faire de facteur, pas du code.

**Options.**
1. Garder les bornes Java. Identité avec Java. Risque d'exclure des cotes normales de low whistle : comparer avec le cas d'essai de `docs/plan.md`.
2. Bornes réglables dans l'interface, valeurs initiales Java. Identité garantie pour les fixtures. Effort faible.
3. Bornes réglables, valeurs initiales calculées selon la tonalité. Plus pratique. Il faut une règle, qui ne vient pas du code.

**Recommandation.** Option 2 pour la première version (le plan demande déjà des « limites réglables »). Option 3 plus tard, si vous fournissez une règle.

**Pour trancher.** Vos valeurs d'usage pour un low whistle (écart max entre deux doigts, diamètre max couvrable).

**Décision du 14/12/2026.** Modifier les bornes pour qu'elles couvrent un low whistle, d'après les exemples disponibles, avec une marge. Appliqué : profil `lowWhistle` dans `src/engine/optimization/whistleDefaults.ts`, tiré des deux plans de Gonzato (`docs/plan.md`) avec environ 25 % de marge. Ø trou max 9,1 → 16 mm ; écart max entre trous voisins 40 → 60 mm ; longueur de perce max 600 → 800 mm. Le reste garde les valeurs Java (écart entre les mains ≤ 100 mm, dernier trou → pied ≤ 200 mm, minimums inchangés). Le profil `java` reste celui des tests d'identité. L'interface utilisera `lowWhistle`, bornes réglables. Test : `tests/optimization/lowWhistleBounds.test.ts`. Incertain : un trou de 16 mm peut être difficile à boucher ; la marge n'est pas tirée d'une mesure de main.

### A4. BOBYQA : porter le code de commons-math3 ou prendre une bibliothèque ?

**Contexte.** BOBYQA est l'algorithme qui ajuste les cotes pas à pas pour réduire l'erreur. C'est l'optimiseur de presque toutes les fonctions du whistle (`modele.md` §8.2).

**Ce que dit le code.**
- `R/optimization/ObjectiveFunctionOptimizer.java` l. 494-536 : `BOBYQAOptimizer` de commons-math3, avec 2n+1 points d'interpolation et des rayons de confiance calculés par WIDesigner (`R/optimization/BaseObjectiveFunction.java` l. 292-310, 348-391).
- Le source de commons-math3 n'est pas dans le dépôt : seulement `releases/2/lib-2.6/commons-math3-3.6.1.jar`.

**Pourquoi la lecture ne suffit pas.** L'algorithme lui-même est dans la bibliothèque, non lue. Sa taille et ses réglages internes sont inconnus ici. La licence n'est pas lisible dans le dépôt (C1).

**Options.**
1. Porter `BOBYQAOptimizer` de commons-math3 3.6.1 en TypeScript. Meilleure chance d'identité avec les fixtures (même suite de points). Effort important. Dépend de C1.
2. Bibliothèque JavaScript existante. Effort faible. Les résultats finaux devraient être proches, mais pas identiques pas à pas : comparer les cotes finales et l'erreur finale, avec une tolérance.
3. Autre optimiseur local simple (par exemple Nelder-Mead). Effort faible. Résultats différents ; à justifier.

**Recommandation.** Option 1 si C1 confirme une licence compatible. Comparer les fixtures sur le résultat final (cotes, erreur), pas sur chaque itération.

**Pour trancher.** C1, puis la phase 2 : le Java est-il stable (même résultat à chaque lancement) ? Si oui, viser l'identité.

### A5. Optimiseurs globaux (DIRECT) et CMA-ES : reportés ?

**Contexte.** DIRECT explore tout l'espace des bornes pour éviter un mauvais minimum local. Il sert aux entrées « Global » du menu Java (A à D). CMA-ES ne sert que si une seule variable est optimisée avec BOBYQA (un seul trou, par exemple).

**Ce que dit le code.**
- DIRECT est du code du projet : `R/math/DIRECTOptimizer.java` (1249 lignes), `DIRECT1Optimizer` (145), `DIRECTCOptimizer` (463). Il est déterministe (aucun tirage aléatoire). Il est suivi d'un passage de BOBYQA (`ObjectiveFunctionOptimizer.java` l. 194-221).
- Une préférence Java peut imposer DIRECT à toute optimisation à plusieurs variables (`R/gui/StudyModel.java` l. 931-937, 1201-1217).
- CMA-ES : `HoleSizeObjectiveFunction` (un seul trou) et `MergedObjectiveFunction` (une seule dimension) (`modele.md` §8.2). Il utilise un générateur aléatoire sans graine fixée (`ObjectiveFunctionOptimizer.java` l. 577).

**Pourquoi la lecture ne suffit pas.** L'utilité réelle de DIRECT pour un low whistle à 6 trous dépend des résultats : BOBYQA seul trouve-t-il le même optimum ?

**Options.**
1. Reporter DIRECT et CMA-ES après la première version. Effort le plus faible. Un whistle à 1 trou ne s'optimiserait pas (cas marginal) ; ou remplacer ce cas par Brent, déjà porté.
2. Porter DIRECT-C tout de suite (environ 1850 lignes Java). Identité possible avec Java. Effort important.
3. Porter CMA-ES. Identité impossible à cause du hasard sans graine.

**Recommandation.** Option 1. Pour le cas à une variable, utiliser Brent et documenter l'écart avec Java.

**Pour trancher.** En phase 2, lancer les optimisations locales et globales sur un même exemple et comparer l'erreur finale.

**Mise à jour phase 2 (13/12/2026).** Dans les cas whistle couverts, DIRECT n'est déclenché que par l'optimisation globale (GlobalHolePosition, cas roughCut du test Java). CMA-ES n'est jamais déclenché. Voir `docs/fixtures.md`.

### A6. Faut-il exposer le « niveau de souffle » ?

**Contexte.** Un whistle ne joue pas exactement à la fréquence de résonance : la note monte quand on souffle plus fort. Le Java modélise cela avec un niveau de souffle de 0 à 10. Il fixe où se place chaque note dans sa plage jouable.

**Ce que dit le code.**
- `R/modelling/LinearVInstrumentTuner.java` l. 60-67, 98-132 : tables de fractions selon le niveau.
- Défaut : 5 (`R/gui/WhistleStudyModel.java` l. 140 ; préférence `DEFAULT_BLOWING_LEVEL` = 5, `R/gui/OptimizationPreferences.java` l. 50).

**Pourquoi la lecture ne suffit pas.** Le code donne le mécanisme, pas la valeur adaptée à un joueur de low whistle. C'est un choix d'usage.

**Options.**
1. Fixer 5, non réglable. Identité avec Java par défaut. Simple.
2. Réglable de 0 à 10, défaut 5. Identité conservée au défaut. Effort faible. Utile si votre façon de souffler diffère.

**Recommandation.** Option 2, rangée dans les réglages avancés.

**Pour trancher.** Votre choix. Plus tard, une calibration sur une flûte réelle peut indiquer le bon niveau.

**Appliqué le 14/12/2026 (phase 5, tâche 6), confirmé par l'utilisateur le 14/12/2026.** Option 2 : réglable de 0 à 10, défaut 5, dans les réglages avancés.

### A7. Quels optimiseurs et calibrateurs dans la première version ?

**Contexte.** Le Java propose 16 entrées pour le whistle : taille des trous, position des trous, les deux, conicité, diamètres de perce, plus les versions « Global » et la calibration (`analyse-java.md` §3). Le plan (`docs/plan.md`) prévoit pour la v1 : position et diamètre des trous, et calibration.

**Ce que dit le code.**
- Optimiseurs de trous : `HoleSizeObjectiveFunction`, `HolePositionObjectiveFunction`, `HoleObjectiveFunction` (`modele.md` §8.2).
- Quand la longueur change, la perce est ajustée selon un mode : `PRESERVE_TAPER` (garde la conicité du bas) pour « Hole Spacing » et « Hole Size+Spacing » ; `MOVE_BOTTOM` (garde le diamètre du bout) pour « A. Hole Spacing Global » (`R/gui/WhistleStudyModel.java` l. 400-408, 445-447).
- Calibration : « 1. Whistle Calibrator » (hauteur de fenêtre + beta) est au menu ; « 1.1 Window Height » et « 1.2 Beta » n'y sont pas (`WhistleStudyModel.java` l. 155-227).

**Pourquoi la lecture ne suffit pas.** Le périmètre est un choix de produit. Pour un tube cylindrique (cas courant en low whistle), les deux modes de perce donnent le même résultat ; ils diffèrent pour une perce conique.

**Options.**
1. Trois optimiseurs de trous (taille, position, les deux) en `PRESERVE_TAPER`, plus le calibrateur combiné. Couvre le plan. Effort modéré.
2. Option 1 plus les deux calibrateurs séparés. Peu d'effort en plus (même code, un évaluateur chacun).
3. Tout le menu Java. Effort important ; hors plan.

**Recommandation.** Option 2. Les optimiseurs de perce viendront après la v1.

**Pour trancher.** Votre choix.

---

## B. Questions que l'exécution en phase 2 tranchera

### B1. Produire les fixtures avec un petit programme Java autonome, sans JIDE ?

**Contexte.** Il faut des résultats Java de référence pour tester chaque classe portée. L'interface Java dépend de JIDE, une bibliothèque commerciale.

**Ce que dit le code.**
- `WhistleStudyModel` et les tests d'optimisation Java passent par des classes d'interface (`analyse-java.md` §4, §7).
- Le calcul seul n'a besoin que de `WhistleCalculator`, `PlayingRange`, `LinearVInstrumentTuner`, des évaluateurs et des fonctions objectif (`analyse-java.md` §2), plus commons-math3, JAXB et Dozer pour lire le XML.

**Pourquoi la lecture ne suffit pas.** Seule une compilation montrera si ces classes se compilent sans JIDE (dépendances cachées, imports).

**Options.**
1. Programme Java autonome qui appelle directement ces classes et écrit des JSON. Pas de JIDE. Contrôle total des entrées (air, niveau de souffle).
2. Passer par `WhistleStudyModel` et les tests existants. Il faut les jars JIDE. Une clé de licence JIDE se trouve dans un test (`T/optimization/WhistleOptimizationTest.java`) : elle ne doit pas être recopiée.

**Recommandation.** Option 1. Les fonctions objectif se construisent sans l'interface : reproduire en quelques lignes le câblage de `WhistleStudyModel` (évaluateur, bornes).

**Pour trancher.** Compiler le programme en phase 2.

**Décision du 13/12/2026.** Option 1 retenue : programme Java autonome, sans l'interface.

**Mise à jour du 13/12/2026 (inventaire, rien exécuté).**
- JDK installé le 13/12/2026 : OpenJDK 1.8.0_514 (`java` et `javac`), la version de développement de WIDesigner.
- Le dépôt contient toutes les bibliothèques d'exécution : `releases/2/lib-2.6/` (commons-math3 3.6.1, JAXB, Dozer, slf4j, et les jars JIDE).
- Le programme compilé est aussi présent : `WIDesigner-2.6.0.jar` dans `releases/2/WIDesigner-2.6.0.zip`. On peut s'en servir comme bibliothèque, ou recompiler depuis `src/main` pour être sûr de la correspondance avec le commit.
- Manquent pour les tests Java : JUnit 4 et XMLUnit, absents du dépôt. À télécharger seulement si on fait tourner ces tests (B4).
- Un programme autonome sans interface n'a besoin ni de JIDE ni des options Java 9+ de `run_WIDesigner_java-9.cmd`, qui concernent Swing.

### B2. Tolérances internes de commons-math3

**Contexte.** Plusieurs calculs cherchent une fréquence par approximations successives. Ils s'arrêtent quand la précision est jugée suffisante. Ces seuils changent légèrement les résultats.

**Ce que dit le code.**
- `R/modelling/PlayingRange.java` l. 269-270 : `new BrentSolver()` sans argument, donc avec les précisions par défaut de la bibliothèque. `BrentOptimizer(0.0001, 0.0001)`, explicite.
- BOBYQA et CMA-ES ont aussi des réglages internes (`modele.md` §8.3, §8.4).

**Pourquoi la lecture ne suffit pas.** Ces valeurs sont dans commons-math3, dont le source n'est pas dans le dépôt (seulement le `.jar`). Consigne de phase 1 : ne pas le chercher ailleurs.

**Options.**
1. En phase 2, lire le source officiel de commons-math3 3.6.1 et recopier les valeurs. Identité la plus probable.
2. Choisir nos propres seuils et accepter un petit écart. Plus simple, identité moins bonne.

**Recommandation.** Option 1, avec votre accord pour télécharger le source.

**Pour trancher.** Le source 3.6.1, puis une comparaison des fréquences prédites (fixtures `PlayingRange`).

**Mise à jour phase 2 (13/12/2026).** Tranché à l'exécution, sans le source : BrentSolver par défaut, précision absolue 1e-6, relative 1e-14, sur la fonction 1e-15. BrentOptimizer(1e-6, 1e-14). BOBYQA : 2n+1 points d'interpolation, rayon initial 0,1 × plus grand écart entre bornes, rayon final 1e-8 × rayon initial. Le détail interne de BOBYQA reste à porter avec une tolérance sur le résultat.

### B3. Résultats non reproductibles

**Contexte.** Une fixture n'est utile que si le Java donne toujours le même résultat pour la même entrée.

**Ce que dit le code.**
- CMA-ES : générateur aléatoire sans graine fixée (`R/optimization/ObjectiveFunctionOptimizer.java` l. 577).
- `SortedPositionList` : ordre non garanti entre deux éléments à la même position (`R/util/SortedPositionList.java` l. 85-98 ; `analyse-java.md` §8, point 14).
- DIRECT, BOBYQA, Brent : aucun tirage aléatoire visible dans le code de WIDesigner.

**Pourquoi la lecture ne suffit pas.** La stabilité réelle dépend de l'exécution (et des internes de commons-math3).

**Options.**
1. Lancer chaque fixture plusieurs fois en phase 2 ; ne garder que les cas stables.
2. Pour les cas instables (CMA-ES), comparer seulement l'erreur finale, avec tolérance.

**Recommandation.** Les deux : vérifier la stabilité, puis adapter la comparaison.

**Pour trancher.** L'exécution répétée en phase 2.

**Mise à jour phase 2 (13/12/2026).** Tranché : trois passages, dont deux depuis zéro, donnent des fichiers identiques au bit près. Le Java est déterministe sur tous les cas couverts.

### B4. Faire tourner les tests Java sous Linux

**Contexte.** Les tests Java fournissent des résultats attendus (par exemple une erreur finale de calibration). Ils sont un bon contrôle du programme de fixtures.

**Ce que dit le code.**
- `T/optimization/WhistleOptimizationTest.java` l. 19 demande `Optimized-D-Tuning.xml` ; le fichier s'appelle `Optimized-D-tuning.xml`.
- La recherche de fichier passe par `ClassLoader.getSystemResource`, sensible à la casse sous Linux (`R/util/BindFactory.java` l. 188-204). Le test échoue donc sous Linux.
- Ce test dépend aussi de JIDE (B1).

**Pourquoi la lecture ne suffit pas.** Il reste à voir si d'autres tests ont le même défaut et ce qu'ils donnent réellement.

**Options.**
1. Reprendre les entrées et valeurs attendues de ces tests dans le programme autonome (B1), avec le bon nom de fichier.
2. Copier et corriger les tests Java en dehors de `reference/` (le dossier de référence reste intact).

**Recommandation.** Option 1.

**Pour trancher.** L'exécution en phase 2.

---

## C. Licence

### C1. Licence de commons-math3 (et du code BOBYQA porté)

**Contexte.** Notre projet est sous GPL v3 ou ultérieure. Porter du code d'une autre bibliothèque exige une licence compatible et le respect de ses mentions.

**Ce que dit le code.**
- Le dépôt ne contient que `releases/2/lib-2.6/commons-math3-3.6.1.jar` (et des versions plus anciennes), sans texte de licence lisible directement.
- `R/gui/images/about.html` l. 13-15 crédite l'« Apache Software Foundation », sans nommer la licence.

**Pourquoi la lecture ne suffit pas.** Le texte de licence est dans l'archive `.jar` ou sur le site du projet, non lus ici. De mémoire, commons-math3 est sous licence Apache 2.0, compatible avec la GPL v3 : à vérifier, pas affirmé.

**Options.**
1. Vérifier la licence dans le `.jar` ou le source officiel, puis porter Brent et BOBYQA en gardant les mentions requises (fichier NOTICE, en-têtes).
2. Ne rien porter de commons-math3 ; écrire ou choisir d'autres implémentations (voir A4).

**Recommandation.** Option 1, vérification en début de phase 2.

**Pour trancher.** Le fichier `LICENSE` et `NOTICE` de commons-math3 3.6.1.

**Mise à jour du 13/12/2026.** `META-INF/LICENSE.txt` du jar `releases/2/lib-2.6/commons-math3-3.6.1.jar` : Apache License 2.0, confirmé. La GPL v3 accepte du code Apache 2.0. Reste à faire au portage : reprendre le `NOTICE.txt` du jar, et vérifier si BOBYQA ou Brent figurent dans l'annexe « derivative works » du même fichier, qui liste des routines dérivées de code C ou Fortran sous d'autres licences.

### C2. Fichiers Java sans en-tête de licence

**Contexte.** On porte du code GPL : il faut garder les auteurs et la licence. Certains fichiers n'ont pas d'en-tête.

**Ce que dit le code.**
- Liste des fichiers sans en-tête : `analyse-java.md` §5 (par exemple `UnflangedEndCalculator`, `Hole`, `BorePoint`, `Note`, `Fingering`, `BoreLengthAdjuster*`, `SortedPositionList`).
- `R/gui/images/about.html` l. 5-12 : tout le programme est sous GPL v3 ou ultérieure, Copyright (C) 2020 Edward Kort, Antoine Lefebvre, Burton Patkau.
- `WWIDesigner/License-gpl-3.0.txt` à la racine du projet.

**Pourquoi la lecture ne suffit pas.** Aucun texte ne rattache chaque fichier sans en-tête à cette licence. C'est très probable, pas écrit.

**Options.**
1. Considérer ces fichiers sous GPL v3+ (licence du dépôt et de l'« À propos »). Porter en citant les `@author` et la source.
2. Demander confirmation aux auteurs avant de porter ces fichiers.

**Recommandation.** Option 1, avec une mention claire de la source dans chaque fichier porté. Notre licence est la même : le risque est faible.

**Pour trancher.** Votre accord ; une demande aux auteurs si vous voulez une certitude.

### C3. Exemples XML comme fixtures dans un dépôt public

**Contexte.** Les fixtures utiliseront des instruments et accords d'exemple du dépôt Java. Notre dépôt est public.

**Ce que dit le code.**
- Exemples sans en-tête : `WWIDesigner/releases/2/WhistleStudy/` et `T/optimization/example/` (`analyse-java.md` §6).
- Parmi eux, `FeadogMk1.xml` et `FeadogMk1-tuning.xml` décrivent un whistle du commerce (cotes et mesures).

**Pourquoi la lecture ne suffit pas.** Le statut des données (mesures d'un produit commercial) n'est pas écrit. Même indice GPL qu'en C2.

**Options.**
1. Copier les exemples utiles dans `fixtures/`, en citant la source.
2. Ne pas copier les exemples Feadog ; utiliser le whistle PVC et des instruments créés par nous.

**Recommandation.** Option 2 par prudence : le whistle PVC et `Optimized-D-Whistle.xml` suffisent pour les fixtures.

**Pour trancher.** Votre choix.

**Décision du 13/12/2026.** Option 1 retenue : les exemples utiles sont copiés dans `fixtures/`, Feadog compris. Chaque fichier copié cite sa source (dépôt WWIDesigner, commit 786ca5b, chemin d'origine) et la licence GPL v3 du dépôt.

### C4. Notice MIT de DIRECT

**Contexte.** Si DIRECT est porté (A5), il faut respecter toutes ses licences.

**Ce que dit le code.** `R/math/DIRECTOptimizer.java` reprend, en plus de la GPL, la notice MIT du code C d'origine (Copyright 2007-2014 Massachusetts Institute of Technology, S. G. Johnson) (`analyse-java.md` §5).

**Pourquoi la lecture ne suffit pas.** La règle est claire ; la question est seulement de savoir si DIRECT sera porté.

**Options.**
1. Porter DIRECT en gardant les deux notices dans le fichier TypeScript.
2. Ne pas porter DIRECT (A5, option 1) : question sans objet.

**Recommandation.** Suivre A5. Si portage : option 1.

**Pour trancher.** La décision A5.

---

## D. Le reste

### D1. Origine et validité des constantes de la fenêtre pour un low whistle

**Contexte.** La fenêtre (l'ouverture sous le biseau) agit sur la hauteur de toutes les notes. Le Java la décrit par une formule empirique : des constantes ajustées sur des mesures, pas déduites de la physique.

**Ce que dit le code.**
- `R/geometry/calculation/SimpleFippleMouthpieceCalculator.java` l. 110-141 : réactance avec 4.30 et 2.87 (sans dimension) ; résistance avec 0.0184 (en m·s⁻¹ᐟ², par analyse des unités, `modele.md` §5.4).
- Commentaires : « Reactance modeled from measurements of real whistles » (l. 110) ; résistance = rayonnement + petit tube de même surface que la fenêtre (l. 136-137).
- Aucune référence d'article, aucun test sur ces constantes. 0.0184 n'apparaît ailleurs que recopiée dans `FluteMouthpieceCalculator` l. 115. `calcZ_old` (l. 145-162), ancien modèle sans constante ajustée, n'explique pas la valeur.

**Pourquoi la lecture ne suffit pas.** Le code ne dit ni sur quels whistles les mesures ont été faites, ni leur taille. Le clone n'a pas d'historique git (clone superficiel). On ne sait donc pas si la formule reste juste pour une grande fenêtre de low whistle.

**Options.**
1. Porter tel quel. Identité avec Java. Validité pour le low whistle à vérifier par la mesure.
2. Rendre ces constantes calibrables plus tard, si des mesures montrent un écart. Effort modéré ; sort de ce que fait le Java.

**Recommandation.** Option 1 pour la v1. Ajouter à la calibration (hauteur de fenêtre, beta) un contrôle sur une vraie flûte.

**Pour trancher.** L'historique du dépôt GitHub d'origine, ou une question aux auteurs ; surtout, des mesures (fmin, fmax) sur un low whistle réel.

### D2. Code mort : porter ou non ?

**Contexte.** Certaines classes ou fonctions existent dans le Java mais ne sont jamais utilisées par le whistle.

**Ce que dit le code.**
- `WhistleEvaluator` jamais créé ; `WhistleCalculator.predictV` jamais appelé (`analyse-java.md` §8, point 2).
- `SimpleFippleMouthpieceCalculator.calcZ_old` et le modèle de compliance du headspace : non appelés (§8, point 12).
- `LinearXInstrumentTuner` : non utilisé par le whistle (`modele.md` §6.4).
- Bornes du Strouhal différentes entre `predictV` (0.01–0.50) et le tuner utilisé (0.13–0.75) (§8, point 5).

**Pourquoi la lecture ne suffit pas.** Le code dit qu'ils sont inutilisés. La question est de savoir s'ils ont une valeur pour nous.

**Options.**
1. Ne pas les porter. Moins de code. Aucun effet sur les résultats.
2. Les porter « au cas où ». Effort sans test de référence possible.

**Recommandation.** Option 1. Les citer dans la documentation de portage.

**Pour trancher.** Votre accord.

### D3. Points de perce tassés et jamais remis en place

**Contexte.** Quand l'optimiseur raccourcit le tube, les points de perce situés plus bas que le nouveau bout sont poussés vers le haut. Si le tube rallonge ensuite, ils ne reviennent pas.

**Ce que dit le code.** `R/optimization/BoreLengthAdjusterPreserveTaper.java` l. 42-62 (même chose dans `BoreLengthAdjusterMoveBottom`) : pas de 0,00001 m ; commentaire l. 50-54 : « will not be undone ».

**Pourquoi la lecture ne suffit pas.** L'auteur reconnaît le défaut. Son effet sur un résultat final n'est pas chiffré. Pour une perce à deux points (cylindre simple), il n'y a aucun point intermédiaire : pas d'effet en pratique.

**Options.**
1. Reproduire. Identité avec Java.
2. Corriger (repartir de la perce d'origine à chaque essai). Écart possible avec Java pour les perces à plusieurs points.

**Recommandation.** Option 1 pour l'identité ; noter le défaut. Revoir si une perce à plusieurs points donne un résultat étrange.

**Pour trancher.** Une fixture en phase 2 avec une perce à plusieurs points, comparée avant et après correction.

### D4. Champs XML ignorés par le calcul

**Contexte.** Le plan prévoit d'importer les fichiers de WIDesigner et d'exporter. Certains champs ne servent pas au calcul du whistle.

**Ce que dit le code.** `fippleFactor`, `windwayLength`, `innerCurvatureRadius`, `termination/flangeDiameter` sont lus mais ignorés (`analyse-java.md` §8, point 11 ; `modele.md` §10.1). `flangeDiameter` est obligatoire dans le schéma.

**Pourquoi la lecture ne suffit pas.** C'est un choix de format pour notre application.

**Options.**
1. Les lire et les réécrire tels quels (aller-retour sans perte), sans les afficher.
2. Les ignorer ; à l'export, écrire une valeur par défaut pour `flangeDiameter`.

**Recommandation.** Option 1 : un fichier ouvert puis enregistré reste lisible par WIDesigner sans perte.

**Pour trancher.** Votre choix.

## E. Phase 5 (interface)

### E1. Comment annuler une optimisation lancée dans un Web Worker ?

**Contexte.** L'optimisation tourne dans un Web Worker pour ne pas figer la page. L'utilisateur doit pouvoir l'arrêter.

**Ce que dit le code.** Le calcul est synchrone (`src/engine/design/optimize.ts`, rappel `shouldCancel`). Un message envoyé au Worker n'est lu qu'après la fin du calcul. Le Java n'a pas ce problème (fil Swing séparé).

**Options.**
1. `worker.terminate()` puis recréer le Worker. Simple. Le résultat partiel est perdu.
2. Drapeau dans un `SharedArrayBuffer` lu par `shouldCancel`. Garde le meilleur point courant. Exige les en-têtes COOP/COEP chez l'hébergeur.

**Recommandation.** Option 1 pour la v1. Valeur provisoire appliquée (14/12/2026).

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 1 (marche chez tout hébergeur statique ; GitHub Pages ne permet pas les en-têtes COOP/COEP).

### E2. Import d'un XML WIDesigner à perce conique

**Contexte.** Le modèle de l'application n'a qu'un diamètre de perce. Des exemples WIDesigner (SamplePVC-Whistle, Optimized-D-Whistle) ont une tête conique.

**Ce que dit le code.** `src/engine/design/whistleXml.ts` : sans option, erreur `boreNotCylindrical` ; avec `simplifyBore`, le diamètre du pied est gardé pour toute la perce (code `boreTaper`).

**Options.**
1. Refuser l'import.
2. Simplifier au diamètre du pied, sur demande de l'utilisateur, avec un avertissement. Change le calcul acoustique.
3. Ajouter un profil de perce au modèle. Effort important.

**Recommandation.** Option 2 pour la v1. Valeur provisoire appliquée (14/12/2026), avertissement à afficher.

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 2, avec avertissement.

### E3. Garder les champs XML non modélisés dans le projet ?

**Contexte.** À l'import XML, certains champs n'ont pas d'équivalent (nom des trous, `fippleFactor`, points de perce intermédiaires, `openEnd`…). Voir aussi D4.

**Ce que dit le code.** L'import les liste dans `lost` et ne les réécrit pas (`src/engine/design/whistleXml.ts`).

**Options.**
1. Les perdre, avec une liste affichée à l'import.
2. Les garder dans un bloc « extras » du projet et les réécrire à l'export.

**Recommandation.** Option 1 pour la v1. Valeur provisoire appliquée (14/12/2026). Option 2 si l'aller-retour avec WIDesigner devient un besoin.

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 1.

### E4. L'optimisation du plan RÉ pousse des trous à la borne de 16 mm

**Contexte.** Plan RÉ, valeurs par défaut, mode « taille et position » : écart 15773,3 → 3517,3 en 446 évaluations ; 4 diamètres finissent à 16 mm, la borne haute du profil `lowWhistle` (A3). En taille seule ou position seule, l'écart reste élevé (8175,8 et 9325,8). Mesuré dans le navigateur (`docs/taches/phase5-optimisation.md`).

**Ce que dit le code.** L'optimiseur respecte les bornes fournies (`src/engine/design/optimize.ts`). Le modèle dépend de valeurs provisoires (paroi, fenêtre, canal, beta : voir `docs/passation.md`).

**Options.**
1. Garder 16 mm ; afficher un avertissement quand un trou touche une borne.
2. Abaisser la borne (trous plus faciles à boucher), au prix d'un accord moins juste.
3. Attendre les mesures réelles (paroi, fenêtre) et la calibration avant de juger.

**Recommandation.** Options 1 et 3. Valeur provisoire appliquée : borne de 16 mm inchangée (14/12/2026). L'avertissement de borne atteinte est à ajouter.

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Options 1 et 3 : borne de 16 mm, avertissement affiché ; à revoir après des mesures réelles.

### E5. Arrondi des cotes appliquées

**Contexte.** « Appliquer » arrondit les cotes optimisées à 0,01 mm avant de les reporter dans les cotes du projet.

**Ce que dit le code.** Choix d'interface, pas dans le Java (WIDesigner garde la valeur double). Signalé à l'écran.

**Options.** 1. Arrondi à 0,01 mm. 2. Pas d'arrondi. 3. Arrondi à 0,1 mm (précision d'atelier).

**Recommandation.** Option 1. Valeur provisoire appliquée (14/12/2026).

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 1 (0,01 mm).

### E6. Origine des valeurs calibrées

**Contexte.** La calibration (tâche 8) tire la hauteur de fenêtre et beta de fréquences mesurées.

**Ce que dit le code.** `Origin` (`src/engine/design/whistle.ts`) vaut `plan`, `hypothese`, `saisie` ou `calcul` ; pas de « mesure ». Les valeurs calibrées sont marquées `calcul` ; l'écran le dit. L'interface arrondit la fenêtre à 0,01 mm et beta à 0,001 (voir E5).

**Options.**
1. Garder `calcul`.
2. Ajouter une origine `calibration` (calculée depuis des mesures), distincte sur les planches.

**Recommandation.** Option 2 à terme : le schéma doit montrer l'origine « mesure » (`.claude/agents/schemas.md`). Valeur provisoire appliquée : option 1 (14/12/2026).

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 1 pour la v1, option 2 (origine « calibration ») après la v1.

### E7. Garder le projet courant dans le navigateur (localStorage) ?

**Contexte.** Le projet s'enregistre en fichier JSON. Un rechargement de page perd les modifications non enregistrées.

**Ce que dit le code.** Non fait (`docs/taches/phase5-fichiers.md`) : un enregistrement automatique au démarrage écraserait le projet gardé.

**Options.** 1. Rien (fichier JSON seulement). 2. Sauvegarde automatique et bouton « Reprendre le dernier projet » au démarrage.

**Recommandation.** Option 2, après la v1. Valeur provisoire appliquée : option 1 (14/12/2026).

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 1 pour la v1, option 2 après la v1.

### E8. Garder les mesures de calibration dans le projet ?

**Contexte.** Relecture de la phase 5 (`docs/taches/phase5-relecture.md`, écart 3). Les fréquences mesurées saisies pour la calibration sont un état local du panneau.

**Ce que dit le code.** `CalibratePanel.svelte` l. 47 et 60-64 : absentes du projet JSON (`src/engine/design/project.ts`, version 1). Les fmin/fmax d'un accord XML importé ne remplissent pas le tableau des mesures. Dans le Java, les mesures sont les fmin/fmax de l'accord (Tuning).

**Options.**
1. Rien : mesures à ressaisir.
2. Ajouter les mesures au projet JSON (version 2, lecture de la version 1 gardée) et remplir le tableau depuis les fmin/fmax d'un accord XML importé.

**Recommandation.** Option 2, au début de la phase suivante. Valeur provisoire : option 1 (14/12/2026), signalée par le texte du panneau.

**Décidé le 14/12/2026 par l'utilisateur (recommandation retenue).** Option 2, faite en phase 6 (tâche 1).

## F. Décisions du 14/12/2026 (utilisateur)
- `FastMath` : non porté. Même optimum que le Java ; trajectoire différente acceptée.
- Valeurs absentes des plans de Gonzato (paroi, fenêtre, canal, bouchon, beta) : valeurs supposées gardées, marquées « hypothèse ».
