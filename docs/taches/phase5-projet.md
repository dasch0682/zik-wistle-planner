# Phase 5, tâche 9 (moteur) : projet JSON et conversion XML WIDesigner

Date : 14/12/2026. Sans interface. Commit Java de référence : 786ca5b (via le lecteur/écrivain de `phase5-xml.md`).

## Fichiers
- `src/engine/design/project.ts` : `Project`, `serializeProject`, `parseProject`, `ProjectError` (codes `notJson`, `notProject`, `versionMissing`, `versionUnsupported`, `fieldMissing`, `fieldType`, `fieldValue`, plus `path` et `detail`). Format : champs `format` = `zik-wistle-planner-project` et `version` = 1.
- `src/engine/design/whistleXml.ts` : `exportInstrumentXml`, `importInstrumentXml`, `exportTuningXml`, `importTuningXml`, `exportWhistleXml` (les deux fichiers), et les niveaux objet `whistleToInstrument`, `instrumentToWhistle`, `notesToTuning`, `tuningToNotes`. Erreur `WhistleXmlError` (codes `xml`, `noMouthpiece`, `missingField`, `mouthpiecePosition`, `noHoles`, `holeHeights`, `boreStart`, `boreNotCylindrical`, `noteName`, `noNotes`, `fingeringLength`).
- `tests/design/project.test.ts` (25 tests), `tests/design/whistleXml.test.ts` (31 tests).

## Contenu du projet JSON
`name`, `whistle` (11 cotes avec valeur, origine, réserve éventuelle ; trous position et diamètre avec origine), `key.midi`, `temperament`, `tuning` (notes, fréquence ou null, min, max, doigté, poids), `air`, `blowingLevel` (0 à 10), `optimization` (`mode`, `profile`, `bounds` en mm ou null).

Choix : la validation vérifie la forme et que les nombres sont finis, pas la calculabilité (`validateDesign` et `validateAir` restent à l'interface), pour qu'un travail en cours soit enregistrable. Les champs inconnus sont ignorés à la lecture. Un fichier de version différente est refusé (`versionUnsupported`) : pas de migration tant qu'il n'y a qu'une version.

## Correspondance modèle et XML
Export : mouthpiece en position 0 ; fipple = fenêtre, canal d'air ; beta ; 2 points d'alésage (face du bouchon à `-(windowLength + plugRecess)`, pied à `length`, diamètre `innerDiameter`) ; trous de hauteur `wallThickness` ; `flangeDiameter` = `outerDiameter` ; unité mm. Même disposition que `toInstrument` (`predictTuning.ts`). Le nom (obligatoire dans le XML) et la description sont des paramètres, pas des champs du modèle.

## Non modélisé (rien n'est inventé)
À l'import, listé dans `lost` : `fippleFactor`, nom des trous, `innerCurvatureRadius`, nom des points d'alésage, points d'alésage intermédiaires, `openEnd` du doigté. Ils ne sont pas réécrits à l'export (le modèle ne les a pas) ; le lecteur XML de bas niveau, lui, les conserve (D4).
Refus (erreur) : instrument sans trou (l'épaisseur de paroi vient de la hauteur des trous), trous de hauteurs différentes, mouthpiece hors de la position 0, fenêtre, canal, beta absents, début d'alésage dans la fenêtre.
Alésage non cylindrique : refusé (`boreNotCylindrical`) sauf option `simplifyBore`, qui garde le diamètre du pied pour tout l'alésage et note `boreTaper` dans `lost`. Choix à valider : le pied couvre l'essentiel de la longueur, mais c'est un changement du calcul acoustique.
Origine et réserve des cotes : absentes du XML ; les valeurs importées ont l'origine `saisie`.
`plugRecess` est dérivé par soustraction, arrondi à 1e-9 mm.

## Vérifications
- Aller-retour JSON : égalité stricte (`toEqual`) sur un projet complet (origines, réserves, fréquence null, bornes) ; texte stable au second passage ; 14 cas d'erreur avec code et chemin.
- Aller-retour XML : 2 plans Gonzato, un cas modifié, 200 tirages aléatoires (4 décimales) ; accord (poids, min, max, null) ; sans perte sur les champs du modèle.
- Import des fixtures : FeadogMk1 (cylindrique, valeurs vérifiées une à une) ; SamplePVC-Whistle et Optimized-D-Whistle (tête conique, `simplifyBore` requis, réécriture stable) ; les 6 accords (réécriture identique) ; les 3 `*Constraints.xml` rejetés (`xml`).
- `npm test` : 53 fichiers, 678 passés, 1 ignoré (déjà ignoré). `npm run check` : 0 erreur.
- Non vérifié : la lecture par WIDesigner d'un fichier écrit ici (Java non exécuté) ; les unités autres que mm testées seulement en cm.

## Questions
1. Alésage conique à l'import (SamplePVC, Optimized-D, donc tout whistle réel avec tête conique). Ce que dit le code : le modèle n'a qu'un diamètre. Options : refuser ; simplifier au diamètre du pied avec avertissement ; ajouter un profil d'alésage au modèle. Recommandation : simplifier avec avertissement visible dans l'interface (appliqué, sur demande de l'utilisateur via `simplifyBore`).
2. Perte des champs non modélisés à l'import dans l'application (D4 option 1 ne vaut que pour le lecteur XML). Option : garder un bloc « extras » dans le projet pour les réécrire. Recommandation : ne pas le faire pour l'instant ; l'interface affiche `lost`.
