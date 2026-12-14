# Phase 5, tâche 1 : lecteur et écrivain XML Instrument + Tuning

Date : 14/12/2026. Étape 16 de `docs/analyse-java.md` §10. Commit Java de référence : 786ca5b.

## Fichiers
- `src/engine/xml/XmlParser.ts` : lecteur XML minimal sans dépendance, sans DOM ni API Node (prologue, commentaires, attributs, espaces de noms, CDATA, entités). Rejette un DOCTYPE.
- `src/engine/xml/XmlError.ts` : erreur unique `XmlError`.
- `src/engine/xml/xmlSupport.ts` : contrôles communs (éléments obligatoires, plages) et écrivain indenté.
- `src/engine/xml/InstrumentXml.ts` : `readInstrument(xml)`, `writeInstrument(instrument)`.
- `src/engine/xml/TuningXml.ts` : `readTuning(xml)`, `writeTuning(tuning)`.
- `tests/xml/xml.test.ts` : 48 tests.
- Modifiés dans le modèle : `src/engine/geometry/Hole.ts` (champ `innerCurvatureRadius`, converti par `convertDimensions` comme en Java), `src/engine/note/Fingering.ts` (`getStoredOptimizationWeight`, absent du Java : `getOptimizationWeight` transforme « non défini » en 1, ce qui changerait le fichier réécrit).

## Choix
- Pas de `DOMParser` : un parseur maison de 200 lignes donne le même comportement dans le navigateur et en test, sans dépendance (portage.md : ni DOM ni Node dans le moteur).
- Unités du fichier conservées (`lengthType` écrit en minuscules, comme le XSD). Aucune conversion.
- D4 option 1 : `fippleFactor`, `windwayLength`, `innerCurvatureRadius`, `flangeDiameter`, `name` des points de perce, `description`, `comment`, poids, `openEnd` sont lus et réécrits.
- Écriture : même présentation que JAXB (`ns2:` + espace de noms, 4 espaces, `5.0` pour un entier flottant). Les nombres sont écrits par `String(x)` (plus courte représentation qui relit la même valeur), donc `1.0E-7` du Java devient `1e-7` (valide en `xsd:double`).
- Contrôles faits : élément racine et espace de noms, éléments obligatoires, éléments inconnus, valeurs numériques, plages (`MoreThanZero`, `ZeroOrMore`, beta >= -1), `lengthType`, booléens, entiers, `borePoint` et `fingering` en au moins un exemplaire, `numberOfHoles` >= 0. Les messages donnent le chemin (`instrument/hole[1]/diameter`) et, pour le XML mal formé, ligne et colonne.

## Écarts avec le Java
- Pas de validation XSD complète : l'ordre des éléments enfants n'est pas imposé (le XSD l'impose) ; le XML lu est plus tolérant.
- `mouthpiece` : seul `fipple` est lu. `embouchureHole`, `singleReed`, `doubleReed`, `lipReed` et `hole/key` donnent une erreur « not supported » (le modèle TypeScript ne les porte pas ; le Java les lit). Un fichier qui les contient n'est donc pas ouvert, ce qui évite de le réécrire en perdant ces éléments.
- Seule la racine `<tuning>` est lue (pas `scale`, `temperament`, `scaleSymbolList`, `fingeringPattern`).
- Le Java ne force pas `Tuning.fingering/note/frequency` ; nous non plus (le XSD note « au moins une fréquence » sans l'exiger).
- Constraints : hors périmètre. Les 3 fichiers `*Constraints.xml` de `fixtures/inputs/` (sur les 12) sont rejetés avec « root element <constraints> found, <instrument> expected » ; testé.
- Lecteur minimal `tests/support/inputs.ts` (non modifié) ignore le nom des points de perce ; le test les compare séparément.

## Vérifications
- `npm test` : 45 fichiers, 563 tests passés, 1 ignoré (déjà ignoré avant). `npm run check` : 0 erreur.
- Les 9 instruments/accords de `fixtures/inputs/` et tous les XML de `fixtures/java/branches/` (9 instruments, 1 accord) donnent des objets égaux (`toEqual`) à ceux de `tests/support/inputs.ts`, et lire-écrire-lire est identique (texte stable au second passage).
- Non vérifié : la lecture par WIDesigner d'un fichier écrit ici (Java non exécuté ; format calqué sur les fichiers d'exemple).
