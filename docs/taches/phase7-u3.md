# Phase 7, U3 : jargon retiré

Date : 14/12/2026. Fichier modifié : `src/ui/i18n.ts` (FR et EN). `ProjectFiles.svelte` et `TuningTable.svelte` : aucun texte en dur, inchangés.

- Retiré : « décision A3 », « E1 », « E4 », « choix de l'interface », SamplePVC, LinearV, mention conique/fippleFactor de l'export XML.
- « fippleFactor » (champs perdus à l'import) devient « facteur du biseau ».
- WIDesigner retiré du corps ; gardé pour le format XML et le pied de page, qui crédite désormais aussi les rapports et doigtés. Lien et licence inchangés.
- Beta : expliqué dans l'introduction de la calibration (`docs/modele.md` § 5.5 et § 9 : agit sur le gain, donc sur fmin seul, si `windwayHeight` est renseigné ; l'application le renseigne).
- `npm run check` : 0 erreur. `npm test` : 699 réussis, 1 ignoré.

## Diff
```diff
diff --git a/src/ui/i18n.ts b/src/ui/i18n.ts
index e122f94..815af35 100644
--- a/src/ui/i18n.ts
+++ b/src/ui/i18n.ts
@@ -244,7 +244,7 @@ const fr: Messages = {
   locale: 'fr-FR',
   title: 'Planificateur de whistle',
   subtitle: 'Low whistles en RÉ et en DO, plans publiés par Guido Gonzato (« The Low-Tech Whistle »)',
-  footerLicence: 'Logiciel libre sous licence GNU GPL version 3 ou ultérieure, sans aucune garantie. Calcul porté de WIDesigner.',
+  footerLicence: 'Logiciel libre sous licence GNU GPL version 3 ou ultérieure, sans aucune garantie. Calcul, rapports et doigtés portés de WIDesigner.',
   footerSource: 'Code source',
   footerLicenceText: 'Texte de la licence',
   reset: 'Revenir au plan',
@@ -284,7 +284,7 @@ const fr: Messages = {
   temperamentLabel: 'Tempérament',
   temperaments: { just: 'juste', equal: 'égal' },
   tuningSource: (key, temp) =>
-    `Accord visé : gamme diatonique sur ${key}, tempérament ${temp}, doigtés de whistle à 6 trous. Rapports et doigtés de WIDesigner (GPL 3 ou ultérieure), diapason LA 440 Hz.`,
+    `Accord visé : gamme diatonique sur ${key}, tempérament ${temp}, doigtés de whistle à 6 trous, diapason LA 440 Hz.`,
   keyChangeNote: 'Changer la tonalité ou le tempérament remplace l’accord visé, modifications comprises.',
   airNote: (t, p, h, c, level) =>
     `Air : ${t} °C, ${p} kPa, humidité ${h} %, CO2 ${c} ppm. Niveau de souffle ${level}. Réglables dans les réglages avancés.`,
@@ -294,7 +294,7 @@ const fr: Messages = {
   removeNote: 'Supprimer la note',
   advancedTitle: 'Réglages avancés : air et souffle',
   airHelp:
-    'L’air dans le tube fixe la vitesse du son, donc toutes les notes. Défaut : air soufflé, valeurs du modèle de whistle et des tests de WIDesigner. Air ambiant : valeurs par défaut des préférences de WIDesigner. Sur l’exemple SamplePVC, l’air ambiant baisse l’accord prédit d’environ 11 cents.',
+    'L’air dans le tube fixe la vitesse du son, donc toutes les notes. Défaut : air soufflé. Sur un tube PVC d’exemple, l’air ambiant baisse l’accord prédit d’environ 11 cents.',
   airBlown: 'Air soufflé (défaut)',
   airAmbient: 'Air ambiant',
   temperature: 'Température (°C)',
@@ -303,7 +303,7 @@ const fr: Messages = {
   co2: 'CO2 (ppm)',
   blowingLevel: 'Niveau de souffle (0 à 10)',
   blowingHelp:
-    'Le niveau de souffle place chaque note dans sa plage jouable (modèle LinearV de WIDesigner). Défaut de WIDesigner : 5.',
+    'Le niveau de souffle (0 à 10) place chaque note dans sa plage jouable. Défaut : 5.',
   note: 'Note',
   fingering: 'Doigté',
   fingeringHelp: '● fermé, ○ ouvert, du biseau vers le pied.',
@@ -382,10 +382,10 @@ const fr: Messages = {
   templateJoinPrevious: (page) => `raccord page ${page}`,
   templateFromBlade: 'cotes depuis le biseau (0), en mm',
   weight: 'Poids',
-  weightHelp: 'Poids : importance de la note dans l’optimisation. Vide = 1 (défaut de WIDesigner), 0 ou négatif = note ignorée.',
+  weightHelp: 'Poids : importance de la note dans l’optimisation. Vide = 1, 0 ou négatif = note ignorée.',
   optimizeTitle: 'Optimisation des trous',
   optimizeIntro:
-    'Cherche les cotes des trous qui rapprochent l’accord prédit de l’accord visé (optimiseur de WIDesigner, bornes en mm).',
+    'Cherche les cotes des trous qui rapprochent l’accord prédit de l’accord visé (bornes en mm).',
   optimizeMode: 'Que faire varier',
   optimizeModes: {
     size: 'Taille des trous',
@@ -393,8 +393,8 @@ const fr: Messages = {
     both: 'Taille et position',
   },
   boundsTitle: 'Bornes (mm)',
-  boundsHelp: 'Bornes pré-remplies : profil « low whistle » du projet (décision A3), plus larges que celles de WIDesigner. Modifiables.',
-  boundsHelpJava: 'Bornes pré-remplies : profil « java » du projet ouvert (celui de WIDesigner). Modifiables.',
+  boundsHelp: 'Bornes pré-remplies : profil « low whistle ». Modifiables.',
+  boundsHelpJava: 'Bornes pré-remplies : profil enregistré dans le projet ouvert, plus étroit que « low whistle ». Modifiables.',
   boundsDefault: 'Bornes par défaut',
   boundsBad: 'Chaque borne basse doit être inférieure à la borne haute.',
   boundMin: 'Min',
@@ -406,7 +406,7 @@ const fr: Messages = {
   optimizeStop: 'Arrêter',
   optimizeRunning: (done, max) => `Évaluations : ${done} (limite ${max})`,
   optimizeStopped: 'Calcul arrêté : aucun résultat, cotes inchangées.',
-  optimizeStopNote: 'Arrêter interrompt le calcul et perd tout résultat partiel (valeur provisoire, décision E1).',
+  optimizeStopNote: 'Arrêter interrompt le calcul et perd tout résultat partiel.',
   optimizeInvalid: 'Corrigez d’abord les cotes ou l’accord : le calcul est impossible.',
   optimizeFailed: 'L’optimisation a échoué.',
   engineBlowingLevel: 'Le niveau de souffle doit être un entier de 0 à 10.',
@@ -431,10 +431,10 @@ const fr: Messages = {
   boundTouched: (label, side, value, bound) =>
     `${label} : ${value} mm, à la borne ${side === 'max' ? 'haute' : 'basse'} (${bound} mm).`,
   boundTouchedNote:
-    'Une valeur à la borne (à 0,01 mm près) peut venir d’un modèle ou de bornes à revoir (valeur provisoire, décision E4).',
+    'Une valeur à la borne (à 0,01 mm près) peut venir d’un modèle ou de bornes à revoir.',
   calibrateTitle: 'Calibration depuis des mesures',
   calibrateIntro:
-    'Ajuste la hauteur de fenêtre et/ou beta pour que les limites de jeu prédites approchent celles que vous avez mesurées sur le sifflet réel.',
+    'Ajuste la hauteur de fenêtre et/ou beta pour que les limites de jeu prédites approchent celles que vous avez mesurées sur le sifflet réel. Beta est un coefficient sans unité du gain de l’embouchure : il ne change que la fréquence minimale jouable prédite.',
   calibrateMode: 'Que calibrer',
   calibrateModes: { window: 'Hauteur de fenêtre', beta: 'Beta', both: 'Les deux (combiné)' },
   calibrateModeUses: {
@@ -467,7 +467,7 @@ const fr: Messages = {
   calibrateApplied: 'Valeurs appliquées (origine « calibration »).',
   calibrateUndo: 'Revenir aux valeurs d’avant',
   calibrateStale: 'Les cotes, l’accord, l’air ou les mesures ont changé depuis ce calcul : relancez-le.',
-  calibrateRounding: 'Appliqué : hauteur de fenêtre arrondie à 0,01 mm, beta à 0,001 (choix de l’interface).',
+  calibrateRounding: 'Appliqué : hauteur de fenêtre arrondie à 0,01 mm, beta à 0,001.',
   calibrateOrigin:
     'Les valeurs calibrées sont marquées « M » (calibration) : elles sont calculées depuis vos fréquences mesurées.',
   filesTitle: 'Fichiers',
@@ -483,7 +483,7 @@ const fr: Messages = {
   resumeNote: 'La sauvegarde automatique reste dans ce navigateur.',
   xmlTitle: 'XML WIDesigner',
   xmlIntro:
-    'L’export écrit deux fichiers (instrument et accord). Le modèle n’a pas d’alésage conique, de nom de trou ni de fippleFactor : ces champs ne sont pas réécrits.',
+    'L’export écrit deux fichiers (instrument et accord).',
   xmlExportInstrument: 'Exporter l’instrument (XML)',
   xmlExportTuning: 'Exporter l’accord (XML)',
   xmlImportInstrument: 'Importer un instrument (XML)',
@@ -497,7 +497,7 @@ const fr: Messages = {
   xmlReplaces: 'L’import remplace les cotes ou l’accord en cours.',
   lostTitle: 'Champs du fichier que le modèle ne garde pas (perdus à l’import) :',
   lostItems: {
-    fippleFactor: 'fippleFactor (facteur du biseau)',
+    fippleFactor: 'facteur du biseau',
     holeName: 'nom des trous',
     holeInnerCurvatureRadius: 'rayon de courbure intérieur des trous',
     borePointName: 'nom des points d’alésage',
@@ -507,7 +507,7 @@ const fr: Messages = {
   },
   taperTitle: 'Alésage non cylindrique',
   taperText:
-    'Ce fichier a un alésage dont le diamètre change (tête conique). Le modèle n’a qu’un diamètre. Simplifier garde le diamètre du pied pour tout l’alésage : le calcul acoustique CHANGE, les notes prédites ne seront pas celles de WIDesigner pour cet instrument.',
+    'Ce fichier a un alésage dont le diamètre change (tête conique). Le modèle n’a qu’un diamètre. Simplifier garde le diamètre du pied pour tout l’alésage : le calcul acoustique CHANGE, les notes prédites ne seront pas celles de l’instrument décrit par le fichier.',
   taperConfirm: 'Simplifier et importer',
   taperCancel: 'Annuler',
   projectErrors: {
@@ -542,7 +542,7 @@ const en: Messages = {
   locale: 'en-GB',
   title: 'Whistle planner',
   subtitle: 'Low D and low C whistles, plans published by Guido Gonzato (“The Low-Tech Whistle”)',
-  footerLicence: 'Free software under the GNU GPL version 3 or later, with no warranty. Calculation ported from WIDesigner.',
+  footerLicence: 'Free software under the GNU GPL version 3 or later, with no warranty. Calculation, ratios and fingerings ported from WIDesigner.',
   footerSource: 'Source code',
   footerLicenceText: 'Licence text',
   reset: 'Back to the plan',
@@ -582,7 +582,7 @@ const en: Messages = {
   temperamentLabel: 'Temperament',
   temperaments: { just: 'just', equal: 'equal' },
   tuningSource: (key, temp) =>
-    `Target: diatonic scale on ${key}, ${temp} temperament, 6-hole whistle fingerings. Ratios and fingerings from WIDesigner (GPL 3 or later), A = 440 Hz.`,
+    `Target: diatonic scale on ${key}, ${temp} temperament, 6-hole whistle fingerings, A = 440 Hz.`,
   keyChangeNote: 'Changing the key or the temperament replaces the target tuning, edits included.',
   airNote: (t, p, h, c, level) =>
     `Air: ${t} °C, ${p} kPa, humidity ${h} %, CO2 ${c} ppm. Blowing level ${level}. Adjustable in the advanced settings.`,
@@ -592,7 +592,7 @@ const en: Messages = {
   removeNote: 'Remove the note',
   advancedTitle: 'Advanced settings: air and blowing',
   airHelp:
-    'The air in the tube sets the speed of sound, hence every note. Default: blown air, values of the WIDesigner whistle model and tests. Room air: WIDesigner preference defaults. On the SamplePVC example, room air lowers the predicted tuning by about 11 cents.',
+    'The air in the tube sets the speed of sound, hence every note. Default: blown air. On an example PVC tube, room air lowers the predicted tuning by about 11 cents.',
   airBlown: 'Blown air (default)',
   airAmbient: 'Room air',
   temperature: 'Temperature (°C)',
@@ -600,7 +600,7 @@ const en: Messages = {
   humidity: 'Relative humidity (%)',
   co2: 'CO2 (ppm)',
   blowingLevel: 'Blowing level (0 to 10)',
-  blowingHelp: 'The blowing level places each note in its playing range (WIDesigner LinearV model). WIDesigner default: 5.',
+  blowingHelp: 'The blowing level (0 to 10) places each note in its playing range. Default: 5.',
   note: 'Note',
   fingering: 'Fingering',
   fingeringHelp: '● closed, ○ open, from blade to foot.',
@@ -678,10 +678,10 @@ const en: Messages = {
   templateJoinPrevious: (page) => `join page ${page}`,
   templateFromBlade: 'dimensions from the blade (0), in mm',
   weight: 'Weight',
-  weightHelp: 'Weight: importance of the note in the optimization. Empty = 1 (WIDesigner default), 0 or negative = note ignored.',
+  weightHelp: 'Weight: importance of the note in the optimization. Empty = 1, 0 or negative = note ignored.',
   optimizeTitle: 'Hole optimization',
   optimizeIntro:
-    'Searches the hole dimensions that bring the predicted tuning closer to the target (WIDesigner optimizer, bounds in mm).',
+    'Searches the hole dimensions that bring the predicted tuning closer to the target (bounds in mm).',
   optimizeMode: 'What to vary',
   optimizeModes: {
     size: 'Hole size',
@@ -689,8 +689,8 @@ const en: Messages = {
     both: 'Size and position',
   },
   boundsTitle: 'Bounds (mm)',
-  boundsHelp: 'Pre-filled with the project "low whistle" profile (decision A3), wider than WIDesigner’s. Editable.',
-  boundsHelpJava: 'Pre-filled with the "java" profile of the opened project (the WIDesigner one). Editable.',
+  boundsHelp: 'Pre-filled with the "low whistle" profile. Editable.',
+  boundsHelpJava: 'Pre-filled with the profile saved in the opened project, narrower than "low whistle". Editable.',
   boundsDefault: 'Default bounds',
   boundsBad: 'Each lower bound must be below its upper bound.',
   boundMin: 'Min',
@@ -702,7 +702,7 @@ const en: Messages = {
   optimizeStop: 'Stop',
   optimizeRunning: (done, max) => `Evaluations: ${done} (limit ${max})`,
   optimizeStopped: 'Calculation stopped: no result, dimensions unchanged.',
-  optimizeStopNote: 'Stop interrupts the calculation and loses any partial result (provisional choice, decision E1).',
+  optimizeStopNote: 'Stop interrupts the calculation and loses any partial result.',
   optimizeInvalid: 'Fix the dimensions or the tuning first: the calculation is impossible.',
   optimizeFailed: 'The optimization failed.',
   engineBlowingLevel: 'The blowing level must be an integer from 0 to 10.',
@@ -727,10 +727,10 @@ const en: Messages = {
   boundTouched: (label, side, value, bound) =>
     `${label}: ${value} mm, at the ${side === 'max' ? 'upper' : 'lower'} bound (${bound} mm).`,
   boundTouchedNote:
-    'A value at a bound (within 0.01 mm) may mean the model or the bounds need a second look (provisional, decision E4).',
+    'A value at a bound (within 0.01 mm) may mean the model or the bounds need a second look.',
   calibrateTitle: 'Calibration from measurements',
   calibrateIntro:
-    'Fits the window height and/or beta so that the predicted playing limits approach those you measured on the real whistle.',
+    'Fits the window height and/or beta so that the predicted playing limits approach those you measured on the real whistle. Beta is a unitless coefficient of the mouthpiece gain: it only changes the predicted minimum playable frequency.',
   calibrateMode: 'What to calibrate',
   calibrateModes: { window: 'Window height', beta: 'Beta', both: 'Both (combined)' },
   calibrateModeUses: {
@@ -762,7 +762,7 @@ const en: Messages = {
   calibrateApplied: 'Values applied (origin "calibration").',
   calibrateUndo: 'Restore previous values',
   calibrateStale: 'The dimensions, tuning, air or measurements changed since this run: run it again.',
-  calibrateRounding: 'Applied: window height rounded to 0.01 mm, beta to 0.001 (interface choice).',
+  calibrateRounding: 'Applied: window height rounded to 0.01 mm, beta to 0.001.',
   calibrateOrigin:
     'Calibrated values are marked "M" (calibration): they are computed from your measured frequencies.',
   filesTitle: 'Files',
@@ -778,7 +778,7 @@ const en: Messages = {
   resumeNote: 'The automatic save stays in this browser.',
   xmlTitle: 'WIDesigner XML',
   xmlIntro:
-    'Export writes two files (instrument and tuning). The model has no tapered bore, hole names or fippleFactor: these fields are not written back.',
+    'Export writes two files (instrument and tuning).',
   xmlExportInstrument: 'Export instrument (XML)',
   xmlExportTuning: 'Export tuning (XML)',
   xmlImportInstrument: 'Import instrument (XML)',
@@ -792,7 +792,7 @@ const en: Messages = {
   xmlReplaces: 'Importing replaces the current dimensions or tuning.',
   lostTitle: 'Fields in the file that the model does not keep (lost on import):',
   lostItems: {
-    fippleFactor: 'fippleFactor',
+    fippleFactor: 'fipple factor',
     holeName: 'hole names',
     holeInnerCurvatureRadius: 'hole inner curvature radius',
     borePointName: 'bore point names',
@@ -802,7 +802,7 @@ const en: Messages = {
   },
   taperTitle: 'Non-cylindrical bore',
   taperText:
-    'This file has a bore whose diameter changes (tapered head). The model has a single diameter. Simplifying keeps the foot diameter for the whole bore: the acoustic calculation CHANGES, and the predicted notes will not match WIDesigner for this instrument.',
+    'This file has a bore whose diameter changes (tapered head). The model has a single diameter. Simplifying keeps the foot diameter for the whole bore: the acoustic calculation CHANGES, and the predicted notes will not be those of the instrument described in the file.',
   taperConfirm: 'Simplify and import',
   taperCancel: 'Cancel',
   projectErrors: {
```
