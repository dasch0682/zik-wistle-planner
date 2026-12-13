# Plan

État au 13/12/2026 : phase 0 faite, sauf l'intégration continue (à ajouter avec le premier code).

## Périmètre de la première version
1. Saisir l'instrument : tonalité, diamètres, longueur, fenêtre, canal d'air, trous, doigtés, accord visé.
2. Calculer l'accord prédit de chaque note et l'écart en cents.
3. Optimiser la position et le diamètre des trous, avec des limites réglables.
4. Calibrer le modèle avec les mesures d'une flûte réelle, si le Java le permet.
5. Enregistrer, exporter, importer. Lire les XML de WIDesigner si possible.
Hors périmètre : flûtes traversières, flûtes amérindiennes, anches.

## Schémas
Vue d'ensemble, bec en coupe, fenêtre et canal d'air, corps et trous, découpes et perçage par étape, gabarit 1:1 sur A4.

## Phases
- [x] 0. Amorçage : consignes, agents, licence.
- [ ] 1. Analyse : `eclaireur` puis `analyste`. Produit `docs/analyse-java.md` et `docs/modele.md`. **Arrêt pour validation.**
- [ ] 2. Référence : faire tourner la version Java, produire `fixtures/` par script.
- [ ] 3. Tranche verticale : une flûte, l'accord prédit, une planche. **Arrêt pour validation.**
- [ ] 4. Moteur : accord, optimisation, calibration.
- [ ] 5. Interface et planches.
- [ ] 6. Relecture, README, publication. **Accord requis avant.**

La tolérance entre Java et TypeScript se fixe à partir des premiers écarts mesurés.

## Points de départ dans le Java
Dossier `WWIDesigner/src/main/com/wwidesigner` : `modelling/WhistleCalculator.java`, `modelling/WhistleEvaluator.java`, `note/`, `optimization/`.
Le calcul utilise Apache Commons Math. L'interface (JIDE) n'est pas reprise.

## Cas d'essai
Low whistle en RÉ, cotes de Guido Gonzato, "The Low-Tech Whistle", p. 14 (mm).
Diamètre intérieur 22, biseau-pied 544, fenêtre 8 x 12 à 14.
Trous (position / diamètre) : 245/9, 282/10, 322/9, 375/8, 406/12, 450/9.
Point de départ, pas vérité de référence.
