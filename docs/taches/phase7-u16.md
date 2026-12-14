# U16 : parcours centré sur la conception (D6)

Date : 14/12/2026.

## Ce qui change
- Sous-titre centré sur la conception. Gonzato est cité sous le sélecteur de plan et dans les noms de plan.
- Étape 1 « Tonalité et tube » : tonalité, puis « Plan de départ (facultatif) », puis les cotes. Aucun plan n'est dit validé ni testé. La page démarre toujours avec les cotes du plan RÉ.
- Sous la tonalité : elle ne recalcule pas les cotes, avec un lien vers l'optimisation.
- Cotes d'un plan intactes et autre tonalité : une ligne le dit (elle disparaît dès que les cotes changent).
- Étape 2 « Accord et trous » : accord puis optimisation. Les modes disent si la longueur varie.
- « Avancé » : calibration, XML, air et souffle.
- Confirmation ajoutée : charger un plan ou réinitialiser les cotes remplacerait une tonalité choisie à la main.

## Essais au navigateur (Chromium sans interface, depuis le plan RÉ, bornes par défaut)
Somme des carrés des écarts, cents² (avant, après). Écart : après optimisation.

| Tonalité | Mode | Avant | Après | Écarts (cents) | Bornes touchées |
|---|---|---|---|---|---|
| SOL (196 Hz) | taille, position, longueur | 6031003,7 | 258829,9 | -122 à +387 (note grave +387) | aucune signalée |
| SOL | position et longueur | 6031003,7 | 74681,8 | -235 à +108 | trou 4-5 et 5-6 : 60 mm (haute) |
| SOL | taille | 6031003,7 | 4125191,7 | -185 à +717 | les 6 diamètres à 4 mm (basse) |
| RÉ aigu (587,3 Hz) | taille, position, longueur | 176134,4 | 88552,4 | -158 à +211 | aucune signalée |
| RÉ aigu | position et longueur | 176134,4 | 101059,0 | -149 à +189 | aucune signalée |
| RÉ aigu | taille | 176134,4 | 138301,4 | -227 à +211 | aucune signalée |

- SOL, trois variables, appliqué : longueur 657,25 ; positions 414,32 / 428,19 / 455,29 / 554,97 / 614,92 / 644,88 ; diamètres 15,01 / 4,52 / 4,53 / 4,28 / 4,03 / 4,04. Résultat inutilisable en l'état.
- RÉ aigu, trois variables, appliqué : longueur 543,92, trous presque inchangés. L'instrument reste celui d'un RÉ grave ; l'écart faible sur la note grave vient sans doute du second registre (déduction, non vérifiée).
- Essai exploratoire (pas une cote) : RÉ aigu après division par 2 à la main de la longueur et des positions : 608796,2 puis 10032,3, écarts -46 à +51. Le point de départ compte beaucoup.
- D'où la phrase ajoutée sous « Optimisation des trous » : le calcul part des cotes affichées.

## Vérifications
- `npm run check` et `npm test`. `appSteps.test.ts` mis à jour.
- 390 px FR (clair) et EN (sombre) : pas de débordement. Planches relues avec les cotes RÉ et les cotes SOL appliquées.
- Non vérifié : Firefox, Safari, impression.

## À réviser
- Tonalité éloignée : il manque un point de départ à l'échelle. Aucune règle n'est ajoutée (moteur inchangé, aucune cote inventée).
- La liste française des tonalités n'a pas d'octave : deux SOL, distingués par les Hz.
- Changer de mode d'optimisation remet encore les bornes par défaut sans confirmation (antérieur).
