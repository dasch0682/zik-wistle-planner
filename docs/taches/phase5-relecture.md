# Phase 5, tâche 10 : relecture de la phase

Date : 14/12/2026. Relecteur. Diff relu : `git diff e314a62..HEAD` (417dfbc à affc341). Java de référence : `reference/WWIDesigner`, commit 786ca5b (vérifié). Aucun fichier de code modifié.
Vérifications lancées : `npm run check` 0 erreur ; `npm test` 53 fichiers, 678 réussis, 1 ignoré. Trois comportements contrôlés par un test jetable hors dépôt (scratchpad) : export XML et enregistrement avec un poids 0,5, optimisation avec 0 trou.

## Bilan
Aucun écart bloquant. 4 écarts à corriger, 14 remarques.

## Bloquant
Aucun.

## À corriger

1. **Poids non entier accepté par la saisie, refusé ensuite.** `src/ui/TuningTable.svelte` l. 96-105 (`type="number" step="any"`). En Java, `optimizationWeight` est un `Integer` (`Tuning.xsd` : `xsd:integer`). Avec un poids 0,5, contrôlé par test :
   - l'optimisation l'utilise tel quel (écart à Java) ;
   - Enregistrer est refusé (`project.ts` l. 154, `int` → `ProjectError fieldValue`) ;
   - Export XML de l'accord : `TuningXml.ts` l. 105-107 lève `XmlError`, que `exportTuningXml` (`whistleXml.ts` l. 274-276) ne convertit pas en `WhistleXmlError`. `ProjectFiles.svelte` l. 77-78 affiche alors `fileUnknownError` (« le fichier n'a pas été chargé », `i18n.ts` l. 506 et 787), un message faux pour un export.
   Correction proposée : saisie entière (`step="1"`, valeur arrondie ou refusée), et `asXmlError` à l'export aussi.

2. **Texte faux sur les notes non mesurées en calibration combinée.** `i18n.ts` l. 423-424 et 705 : « champ vide = note non mesurée, ignorée ». En mode `both`, `FminmaxEvaluator` (`src/engine/modelling/FminmaxEvaluator.ts` l. 104-107, comme le Java) compte une note sans fmin ni fmax contre sa fréquence **cible**, avec le poids `FPLAYING_WEIGHT` = 1. Le comportement est fidèle au Java : la fixture `Optimized-D-tuning.xml` a 17 fréquences pour 13 mesures. Le commentaire de `calibrate.ts` l. 336-338 (« the target `frequency` is not used ») est faux pour ce mode. Seuls les modes `window` et `beta` ignorent les notes sans mesure (erreur 0). Corriger le texte et le commentaire. Si l'on préfère ignorer ces notes (`frequency: null` pour les notes sans mesure), c'est un écart au Java, à décider.

3. **Mesures de calibration perdues.** `CalibratePanel.svelte` l. 47 et 60-64 : les mesures sont un état local, initialisé à vide.
   - Elles ne sont pas dans le projet JSON (`ProjectFiles.svelte` l. 98-112).
   - Elles disparaissent à chaque rechargement.
   - Les `frequencyMin/Max` d'un accord XML importé (`EditableNote`, `TuningTable.svelte`) ne remplissent pas le tableau des mesures. Pourtant, `calibrate.ts` l. 409-416 les remplace par les mesures saisies.
   L'utilisateur doit donc ressaisir ses mesures, et un accord WIDesigner de calibration (`Optimized-D-tuning.xml`) ne sert à rien tel quel. Proposition : lire et écrire les mesures dans `tuning[i].frequencyMin/Max`, déjà présents dans le format JSON et le XML.

4. **Message d'erreur erroné pour une mesure ≤ 0.** `CalibratePanel.svelte` l. 224 : quand `measuresBad` est vrai, le panneau affiche `t.measuredNone` (« Saisissez au moins une fréquence mesurée… »). Il faut un message propre.

## Remarques

### Fidélité au Java
- R1. Câblage conforme à `WhistleStudyModel.getObjectiveFunction` (l. 328-474) et `StudyModel.optimizeInstrument` (l. 915-962). Évaluateurs : Fmax, Fmin, Fminmax ; CentDeviation pour les trous. `HolePositionObjectiveFunction` en `PRESERVE_TAPER` (l. 406-408), `HoleObjectiveFunction` avec son constructeur par défaut (l. 451-452). Calculateur et accordeur sur les mêmes `PhysicalParameters` ; `LinearVInstrumentTuner(blowingLevel)` ; `getOptimizerType()` ; `convertToLengthType()` après succès. Bornes Java du profil `java` identiques (`whistleDefaults.ts`), y compris l'écart entre les mains à l'indice n-3 et le dernier écart à 0,200. Disposition des bornes et libellés « Trou i → trou i+1 » cohérents avec `getGeometryPoint` (`HolePositionObjectiveFunction.ts` l. 85-104).
- R2. Profil `lowWhistle` : les chiffres annoncés (trou 13 mm, écart 48 mm hors mains, perce 614 mm) se retrouvent dans `docs/plan.md` (DO : écarts 41, 42, 60 entre les mains, 36, 48). Pas de chiffre inventé ; la marge de 25 % est une décision (A3, `docs/questions.md`).
- R3. Non portés, et sans effet dans l'interface : le garde-fou Java `nrDimensions < 1` (`ZeroException`) et `validHoleCount`. Contrôlé : 0 trou en mode taille lève une erreur, pas de boucle. `validateDesign` couvre le nombre de doigtés.
- R4. Les modes calibration « fenêtre seule » et « beta seule » ne sont pas au menu Java (sans `addSub`, `WhistleStudyModel.java` l. 161-166). Ce point est déjà noté dans `analyse-java.md` l. 128 et `modele.md` l. 321. Le libellé `calibrate.ts` l. 345 (« "1.1" », « "1.2" ») peut laisser croire le contraire.
- R5. XML : contrôles conformes à `Instrument.xsd` et `Tuning.xsd` (plages `MoreThanZero`/`ZeroOrMore`, beta ≥ -1, `lengthType`, poids entier, `numberOfHoles` ≥ 0, `note` obligatoire dans `fingering`). Écarts déjà documentés dans `phase5-xml.md` : ordre des enfants non imposé, un seul type d'embouchure. De plus, `XmlParser.ts` l. 49 laisse passer un `&` nu (XML mal formé accepté) et ne normalise pas les fins de ligne CR LF. Sans effet sur les fichiers WIDesigner.
- R6. `whistleXml.ts` l. 165-189 : les trous ne sont pas triés à l'import, contrairement aux points de perce (l. 149). Un fichier aux trous désordonnés donne l'erreur `holeOrder`, sans plantage. L. 127 : le facteur pour `in` vaut 25,400000000000002 (arrondi flottant négligeable).

### Cotes et chiffres de l'interface
- R7. Aucune cote inventée trouvée dans `src/ui/` ni dans les planches. Les constantes des `*Layout.ts` sont des constantes de mise en page (marges, zoom, bouts « non modélisés »). Les arrondis (0,01 mm ; beta 0,001) et le seuil E4 (0,01 mm) sont affichés et marqués provisoires. « Environ 11 cents » (`i18n.ts`, aide de l'air) vient de `docs/questions.md` l. 70 (11,4 cents mesurés). LA 440 Hz vient de `targetTuning.ts`, vérifié par les tests sur les accords WIDesigner.
- R8. `templateLayout.ts` l. 95 : le périmètre (largeur de la bande du gabarit) a l'origine « calcul ». Il découle pourtant du diamètre extérieur, qui est une hypothèse. Le texte du gabarit affiche ce diamètre avec « H » juste à côté, donc rien n'est caché. Même chose pour les valeurs « calcul » de l'optimisation et de la calibration, qui reposent sur des hypothèses (hauteur de fenêtre, beta).
- R9. `OptimizePanel.svelte` l. 161-166 : Appliquer arrondit aussi une cote que l'optimiseur n'a pas changée (mode taille : positions). Une position saisie avec plus de 2 décimales passe alors en « calcul ».

### Interface
- R10. **Boucle d'effets (`effect_update_depth_exceeded`).** À la lecture, le code de HEAD ne peut pas la produire.
  - L'effet `OptimizePanel.svelte` l. 62-69 lit `bounds` (prop `$bindable` liée à `optBounds` de `App.svelte` l. 47 et 182) et ne l'écrit qu'en cas de mauvaise longueur. Après écriture, la nouvelle valeur a la longueur attendue (`defaultHoleBounds` et `expectedCount` suivent la même disposition Java) : une seule réexécution, puis arrêt.
  - L'effet l. 70-73 n'écrit que `boundsVersion` sous `untrack`.
  - `CalibratePanel.svelte` l. 60-64 converge de même. `ProjectFiles` et `App` n'ont pas d'effet qui réécrit ces états.
  - Les l. 129-130 de HEAD sont dans `w.onmessage` (pas un effet). L'erreur vue en tâche 9 venait sans doute d'un état intermédiaire non commité (non vérifiable) ou du rechargement à chaud de Vite.
  - Fragilité réelle : un effet qui écrit une valeur qu'il lit, avec deux définitions du nombre de bornes. Si elles divergent un jour, la boucle est immédiate. Proposition : remettre les bornes dans les gestionnaires (le changement de mode le fait déjà l. 232-235 ; ajouter le chargement et le changement de nombre de trous) et supprimer l'effet. À défaut, comparer à `defaultHoleBounds(...).lowerBound.length`.
  - Non vérifié au navigateur.
- R11. `OptimizePanel.svelte` l. 262 : un champ de borne vidé donne `NaN`. Lancer est désactivé (correct), mais Enregistrer est alors refusé (`project.ts` l. 89, `fieldType`).
- R12. `OptimizePanel.svelte` l. 300-301 et `CalibratePanel.svelte` : le message du moteur reste en anglais dans l'interface française. Déjà signalé dans `phase5-fichiers.md` pour le XML.
- R13. Projet ouvert avec `profile: 'java'` : les bornes Java sont appliquées, mais l'aide (`i18n.ts` l. 377) annonce le profil « low whistle ». Au réenregistrement, le profil écrit est `lowWhistle` avec les bornes explicites (`ProjectFiles.svelte` l. 110) : le profil d'origine est perdu, sans perte de valeurs.

### Licence et données personnelles
- R14. Licence :
  - Fichiers portés (`study.ts`, `optimize.ts`, `calibrate.ts`, `whistleDefaults.ts`, `InstrumentXml.ts`, `TuningXml.ts`, `targetTuning.ts`) : source, commit, copyright Java (Kort, Lefebvre, Patkau), GPL et « Modified 2026-12-14 » présents.
  - Détail : `study.ts` l. 5 et `optimize.ts` l. 6 ne citent que `@author Burton Patkau`, alors qu'ils suivent aussi `StudyModel.java` (`@author kort`, l. 67). La ligne de copyright couvre déjà les trois auteurs.
  - `mouthLayout.test.ts`, `overviewLayout.test.ts`, `stepsLayout.test.ts`, `templateLayout.test.ts` n'ont pas d'en-tête de licence. Ce ne sont pas des portages.
  - `fixtures/inputs/wizard/*.xml` : source, commit, licence et « copied unchanged » présents.
  - Rien du guide de Gonzato hors références de page et cotes (déjà dans `docs/plan.md`) ; étapes et notes rédigées en propre.
  - Aucune dépendance ajoutée (`package.json` inchangé dans la phase).
- Données personnelles : aucune trouvée. Recherche de chemins `/home/`, d'adresses e-mail et de secrets dans le diff et les fichiers suivis : rien. Auteur des commits `Claude <noreply@anthropic.com>`. `.claude/launch.json` (suivi) ne contient que `~/.nvm/nvm.sh` et des ports. `.claude/settings.local.json` est ignoré.

## Non vérifié
- Rien n'a été exécuté dans un navigateur : R10 repose sur la lecture du code et le modèle d'exécution de Svelte 5.
- Lecture par WIDesigner d'un XML écrit ici (Java non exécuté).
- `docs/modele.md` : seule la section calibration (l. 321) a été comparée.

## Corrections

Date : 14/12/2026. Écarts 1, 2 et 4 corrigés ; l'écart 3 reste à décider. Fichiers : `src/ui/TuningTable.svelte`, `src/ui/ProjectFiles.svelte`, `src/ui/CalibratePanel.svelte`, `src/ui/i18n.ts`, commentaire de `src/engine/design/calibrate.ts` (code inchangé).
- Écart 1 : poids `step="1"` ; une saisie non entière est arrondie et signalée (`weightInteger`). Enregistrer et exporter passent par `describeWrite` : toute erreur autre que `ProjectError`/`WhistleXmlError` (dont `XmlError`) affiche `exportFailed`, jamais « le fichier n'a pas été chargé ».
- Écart 2 : texte `measuresHelp` (FR, EN) et commentaire de `calibrate.ts` : fenêtre ou beta, note sans mesure ignorée ; combiné, comparée à sa fréquence cible.
- Écart 4 : nouveau message `measuredPositive` (FR, EN) pour une mesure ≤ 0.
- Vérifié dans le navigateur (Chromium headless piloté par CDP, page en français) : saisie 2,6 devient 3 avec le message ; export et enregistrement avec un échec simulé de `URL.createObjectURL` affichent `exportFailed` ; texte d'aide corrigé ; mesure -5 affiche le message propre. Textes anglais non vus à l'écran. Le chemin `XmlError` réel n'est plus atteignable par la saisie (poids arrondis), il est couvert par la même branche.
- `npm run check` 0 erreur ; `npm test` 678 réussis, 1 ignoré.
