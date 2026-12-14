# Point de départ pour une tonalité éloignée (étude)

Date : 14/12/2026. Aucun code modifié. Java lu au commit 786ca5b.
Chemins relatifs à `reference/WWIDesigner/WWIDesigner/src/main/com/wwidesigner`.
T = `reference/WWIDesigner/WWIDesigner/src/test/com/wwidesigner`.

## Réponse courte
- WIDesigner ne fabrique pas d'instrument de départ. L'utilisateur charge un fichier XML.
- Je n'ai trouvé aucune mise à l'échelle par tonalité dans le Java.
- Pour une tonalité éloignée, ses tests utilisent un optimiseur global (DIRECT), pas une mise à l'échelle.
- Recommandation : multiplier les longueurs par le rapport des fréquences, puis optimiser. **Cette règle n'est pas dans le Java. Elle demande votre accord.**

## Ce que fait le code Java

### Instrument de départ
- L'optimiseur prend l'instrument sélectionné dans l'étude (`gui/WhistleStudyModel.java` l. 290-305).
- Les seuls changements d'échelle trouvés sont des conversions d'unités (`geometry/Instrument.java` l. 239-321).
- Recherche faite par mots-clés et lecture des classes du whistle. L'interface graphique n'a pas été lue en entier.
- Un facteur multiplicatif existe dans les tests seulement, pour perturber un instrument (`T/optimization/PerturbedInstrumentOptimization.java` l. 95-125). Il multiplie la longueur, les positions et les diamètres des trous. Ce n'est pas une règle de conception. Les tests whistle lus l'appellent avec 1.

### Exemples fournis
- `releases/2/WhistleStudy/instruments/` : `SamplePVC-Whistle.xml` et `FeadogMk1.xml`. Longueurs 267,5 et 265,5 mm.
- Accords fournis : RÉ4, RÉ5, LA4, SI bémol 4 (`docs/analyse-java.md` §6).
- Aucun instrument low whistle.

### Optimiseur de longueur
- `optimization/LengthObjectiveFunction.java` l. 53-116. Une variable : la position du bas de la perce. Brent. Les trous ne bougent pas.
- Critère : la note tous trous fermés, réactance à 1,001 × f (`modelling/BellNoteEvaluator.java` l. 18, 44-64).
- Retiré du menu whistle (`gui/WhistleStudyModel.java` l. 167-169, commentées). Le cas reste dans le code (l. 364-370).
- Non porté chez nous. Seul, il ne placerait pas les trous.

### Optimiseurs de trous
- Variables : longueur, écarts entre trous, diamètres (`optimization/HolePositionObjectiveFunction.java` l. 86-132, `HoleObjectiveFunction.java` l. 24-46).
- Bornes absolues, en mm, indépendantes de la tonalité (`gui/WhistleStudyModel.java` l. 120-126, 393-473). Longueur 200-600 mm.
- Un fichier de contraintes les remplace (l. 774-793). Celui livré pour le whistle monte la longueur à 700 mm (`releases/2/constraints/WhistleStudyModel/HoleObjectiveFunction/DefaultHoleConstraints.xml`).
- Un point de départ hors bornes est ramené sur la borne (`optimization/BaseObjectiveFunction.java` l. 265-286).
- BOBYQA est local. Le résultat dépend du départ.

### Optimiseurs globaux
- Menu A à D. DIRECT explore les bornes, puis BOBYQA affine (`optimization/ObjectiveFunctionOptimizer.java` l. 194-221). 40000 évaluations pour taille et position (`GlobalHoleObjectiveFunction.java` l. 35-42).
- Le test `roughCutTest` (`T/optimization/WhistleOptimizationTest.java` l. 62-98) part d'un whistle RÉ5 et vise LA4 :
  1. « A. Hole Spacing Global » (positions seules) ;
  2. puis « 4. Hole Size+Spacing » (local).
  Résultat attendu par le test : norme 866,7, longueur 362,1 mm.
- DIRECT n'est pas porté chez nous (A5).

## Essais avec notre moteur
Script temporaire hors dépôt, non conservé. Plan RÉ, tempérament juste, mode taille et position, bornes `lowWhistle`, air et souffle par défaut. Norme : somme pondérée des carrés des écarts (cents²). Ces chiffres sont des sorties du modèle, pas des mesures.

« × rapport » : longueur et positions multipliées par f(RÉ4) / f(tonalité). Tube, diamètres et fenêtre inchangés.

| Tonalité | Rapport | Depuis le plan : norme, écarts | Depuis × rapport : norme, écarts |
|---|---|---|---|
| SOL3 | 1,498 | 259383 ; -121 à +388 | 8968 ; -35 à +62 (longueur bloquée à 800) |
| LA3 | 1,335 | 229019 ; -146 à +337 | 3577 ; -37 à +31 |
| DO4 | 1,122 | 15004 ; -41 à +67 | 3732 ; -37 à +32 |
| RÉ4 (témoin) | 1 | 3579 ; -38 à +31 | — |
| LA4 | 0,667 | 659417 ; -185 à +453 | 18926 ; -62 à +49 |
| RÉ5 | 0,5 | 88552 ; -158 à +211 | 10032 ; -46 à +51 |

- SOL3 avec bornes de longueur et d'écarts aussi × rapport : 3477 ; -35 à +31. Longueur 830 mm. Écarts entre trous 47 à 71 mm, trois trous de 16 mm (borne). Jouabilité non vérifiée.
- De LA3 à DO4, on retombe au niveau du plan RÉ lui-même.

Depuis les exemples Java (perce ramenée à un cylindre, donc simplifiée), bornes `java` :

| Départ | RÉ5 | DO5 |
|---|---|---|
| SamplePVC | 4745 ; -41 à +33 | 4482 ; -40 à +32 |
| Feadog | 3704 ; -39 à +32 | 23297 ; -53 à +101 |

- Avec les bornes `lowWhistle`, le Feadog en RÉ5 donne des trous de 16 mm sur une perce de 12 mm. Ces bornes ne conviennent pas aux tons aigus.
- Plan RÉ / 2 avec les bornes `java` : -232 à +169. Le tube de 22 mm est trop gros pour ces bornes.

## Options

### 1. Départ mis à l'échelle (hors Java)
Un bouton « partir de cotes à l'échelle ». Longueur et positions × rapport des fréquences. Puis l'optimisation actuelle. La borne de longueur doit suivre sous LA3 environ (plan RÉ × rapport > 800 mm).
- Pour : petit travail. Bons essais de SOL3 à DO4.
- Contre : règle hors Java. Tube et fenêtre non traités. LA4 et RÉ5 restent à ±50 à 60 cents.

### 2. Porter DIRECT (la voie de WIDesigner)
- Pour : fidèle. Démontré par un test Java pour RÉ5 → LA4.
- Contre : environ 1850 lignes (A5). Bornes à régler quand même. Non essayé sur nos low whistles : résultat inconnu.

### 3. Départs tirés d'exemples
Proposer SamplePVC ou Feadog pour les tons aigus, les plans Gonzato pour RÉ4 et DO4. Licence des exemples : voir C3.
- Pour : aucune règle ajoutée. Bons essais en RÉ5.
- Contre : rien sous DO4 ni autour de LA4. Il faut choisir les bornes selon l'exemple. La perce de ces exemples n'est pas cylindrique.

## Recommandation
Option 1, limitée et dite pour ce qu'elle est :
- action explicite, jamais automatique ;
- cotes marquées « calcul », avec la mention « règle propre à cette page, absente de WIDesigner » ;
- borne haute de longueur relevée quand le départ la dépasse ;
- avertissement si un trou touche une borne.

Option 2 plus tard, seulement si les écarts restent gênants. Option 3 à part, si vous voulez des whistles aigus.

## Incertain
- La règle d'échelle vient de l'acoustique générale (longueur inverse de la fréquence), pas du code lu.
- La cause des ±35 cents résiduels n'est pas vérifiée.
- Une seule exécution par cas. BOBYQA est sensible au départ.
- Aucun essai en tempérament égal, ni avec un autre diamètre de tube.

## Décision et mise en œuvre (14/12/2026)
- Option 1 acceptée par l'utilisateur.
- Moteur : `src/engine/design/scaledStart.ts`. Interface : bouton à l'étape 1, affiché quand la tonalité n'est pas celle du plan.
- Longueur et positions viennent toujours du plan (RÉ si aucun) : appliquer deux fois ne change rien. Valeurs arrondies à 0,01 mm, origine « calcul ».
- Confirmation si une longueur ou une position affichée ne vient pas d'un plan.
- Bornes : toute borne haute de longueur **ou d'écart** dépassée par les cotes est relevée à 1,25 × la cote. La marge de 25 % est celle du profil `lowWhistle` (A3). Les écarts s'ajoutent à la recommandation : en SOL3, l'écart des trous 5-6 dépasse aussi.
- Vérifié (Chromium, serveur de dev), SOL3 depuis le bouton puis optimisation : norme 94855,7 puis 3510,1 ; écarts -37 à +30 cents. Cinq cotes à une borne (deux écarts à 60 mm, trois trous à 16 mm), signalées à l'écran. Jouabilité non vérifiée.
- Non traité : les bornes `lowWhistle` pour les tons aigus (trous possibles plus gros qu'un tube fin). Non vérifié : Firefox, Safari, impression.
