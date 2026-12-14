# Phase 5, tâche 6 : saisie complète (tonalité, doigtés, accord visé, air)

Date : 14/12/2026. Faite dans la session principale, sans agent.

## Fichiers
- Nouveaux : `src/engine/design/targetTuning.ts`, `tests/design/targetTuning.test.ts`, `fixtures/inputs/wizard/` (7 XML de WIDesigner : A4-Just, Bb4-Just, A4-Equal, D5-Equal, deux tempéraments, un motif de doigtés ; en-tête de source et de licence comme les autres entrées).
- Modifiés : `src/engine/design/predictTuning.ts` (niveau de souffle en paramètre, `validateAir`), `design.ts` (codes `targetFrequency`, `air`), `provisional.ts` (`AMBIENT_AIR`), `whistle.ts` (`gonzatoLowC`), `tests/design/predictTuning.test.ts`, `src/ui/App.svelte`, `src/ui/i18n.ts`.
- `.claude/launch.json` : configuration `dev-alt` (port 5174, `--bypass-lock`) pour lancer un second serveur quand une autre session occupe le 5173.

## Contenu
- Plan de départ : RÉ grave (Gonzato p. 14) ou DO grave (p. 15, cotes de `docs/plan.md`). « Revenir au plan » recharge cotes, tonalité et accord visé du plan choisi.
- Accord visé généré comme l'assistant de WIDesigner : fréquence = rapport × fréquence de référence (`note/wizard/ScalePage.java` l. 376-389). Rapports : fichiers de tempérament diatonique juste et égal de WIDesigner. Doigtés : `diatonic_whistle_fingering.xml`. Référence : tempérament égal, LA4 = 440 Hz.
- Tonalités de SOL3 à RÉ5. Noms de notes : gamme majeure de la tonalité plus septième abaissée, écrite « -nat » comme dans les fichiers WIDesigner (D : C-nat, C#). En français, la tonalité s'affiche en solfège avec sa fréquence, sans numéro d'octave (conventions d'octave variables).
- Tableau éditable : nom, doigté (clic sur un trou), fréquence visée (vide = pas de cible), ajout et suppression de notes. Changer la tonalité ou le tempérament régénère l'accord visé (modifications perdues, signalé).
- A2 et A6 appliqués (recommandations) : réglages avancés repliés ; air soufflé par défaut, bouton « air ambiant » (préférences WIDesigner, CO2 390 ppm) ; température, pression, humidité, CO2 en ppm ; niveau de souffle 0 à 10, défaut 5.
- Une note sans cible n'est pas marquée « sans plage de jeu ».

## Vérification
- `targetTuning.test.ts` : rapports et doigtés identiques aux fichiers ; notes, doigtés et fréquences de D4-Just, D5-Just, A4-Just, Bb4-Just, A4-Equal, D5-Equal reproduits à une unité du dernier chiffre écrit près (D4-Just écrit 783,10 pour 783,106).
- `predictTuning.test.ts` : SamplePVC contre la fixture Java, air soufflé et ambiant, niveaux 0, 5 et 10 ; DO grave en DO ; cible nulle, air hors limites, niveau 11 refusés.
- `npm run check` : 0 erreur. Tests : 603 réussis, 1 ignoré.
- Navigateur (Chromium du volet) : plan DO, bascule d'un trou, cible vide et négative, air hors limites, air ambiant, niveau 10, ajout de note, anglais ; aucune erreur console. Téléphone 375 px : pas de débordement de page, le tableau défile seul. Thème sombre relu.

## Limites
- Nombre de trous fixe (6) : le motif de doigtés WIDesigner est à 6 trous. Ajouter ou retirer un trou n'est pas proposé.
- L'accord RÉ par défaut est maintenant généré, pas lu dans `D4-Just.xml` : écart ≤ 0,05 Hz (arrondi du fichier). `D4_JUST` reste utilisé par les tests.
- Poids d'optimisation et plages min/max des notes non saisissables (tâche 7 pour le poids).
- Le niveau de souffle ne déplace pas toutes les notes dans le même sens (SamplePVC : graves plus hautes, aiguës plus basses au niveau 10) : l'interface n'affirme aucun sens.
