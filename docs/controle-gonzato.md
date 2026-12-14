# Contrôle de l'accord prédit sur les plans de Gonzato

État au 14/12/2026. Résultat provisoire : il repose sur des valeurs supposées.

## Méthode
- Cotes du plan : `docs/plan.md`, cas d'essai.
- Moteur : `src/engine/design/predictTuning.ts` (LinearV, niveau 5).
- Air soufflé : 27 °C, 98,4 kPa, 100 %, CO2 0,04.
- Cible RÉ : `fixtures/inputs/D4-Just.xml`. Cible DO : la même, transposée de deux demi-tons tempérés. Ce n'est pas un accord publié.
- Aucune comparaison Java sur ces deux instruments : la fidélité du moteur est établie par `fixtures/`.

## Valeurs supposées (`src/engine/design/provisional.ts`)
Paroi 1,5 ; diamètre extérieur 25 ; hauteur de fenêtre 3 ; canal d'air 1,5 de haut et 30 de long ; beta 0,4 ; bouchon au ras de la fenêtre (retrait 0). Fenêtre « 8 x 12 à 14 » lue 8 de long, 12 de large.

## Écarts (cents, note prédite contre cible)
| Plan | Première octave | Seconde octave |
|---|---|---|
| RÉ | -8 à +26 | -62 à -18 |
| DO | -4 à +26 | -48 à -12 |

## Sensibilité (RÉ)
| Changement | Première octave | Seconde octave | Effet maximal sur une note |
|---|---|---|---|
| Bouchon reculé de 5 | -9 à +22 | -78 à -25 | 16 |
| Bouchon reculé de 10 | -9 à +18 | -96 à -31 | 34 |
| Paroi 3 | -19 à +7 | -93 à -23 | 40 |
| Hauteur de fenêtre 1,5 | 0 à +39 | -57 à -10 | 14 |
| Hauteur de fenêtre 5 | -19 à +9 | -69 à -28 | 18 |
| Largeur de fenêtre 14 | +2 à +41 | -50 à -7 | 16 |
| Fenêtre 12 de long, 8 de large | -16 à +16 | -88 à -30 | 25 |
| Beta 0,3 | -3 à +35 | -38 à -5 | 24 |
| Beta 0,6 | -16 à +19 | -76 à -26 | 14 |
| Canal de 1 de haut | -12 à +21 | -76 à -24 | 14 |
| Canal de 2,5 de haut | -7 à +28 | -58 à -16 | 4 |

## Lecture
- L'ordre de grandeur est plausible.
- La précision ne peut pas être jugée tant que ces valeurs ne sont pas mesurées.
- Le seuil d'écart acceptable (`docs/plan.md`) reste à fixer.
