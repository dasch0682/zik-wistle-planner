# Plan

État au 13/12/2026 : phases 0, 1 et 2 faites. Intégration continue écrite, pas encore exécutée (rien n'est poussé). Phase 3 faite et validée le 14/12/2026. Phase 4 faite et validée le 14/12/2026. État courant et reprise : `docs/passation.md`. Questions ouvertes : `docs/questions.md`.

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
- [x] 1. Analyse : `eclaireur` puis `analyste`. Produit `docs/analyse-java.md` et `docs/modele.md`. **Arrêt pour validation.**
- [x] 2. Référence : faire tourner la version Java, produire `fixtures/` par script.
- [x] 3. Tranche verticale : une flûte, l'accord prédit, une planche. **Arrêt pour validation.**
- [x] 4. Moteur : accord, optimisation, calibration. **Arrêt pour validation.**
- [ ] 5. Interface et planches.
- [x] 6. Relecture, README, publication. **Accord requis avant.**
- [ ] 7. Lisibilité de l'interface et des impressions (`docs/taches/phase7-ux-plan.md`). **Arrêt pour décisions D1 à D5.**

La tolérance entre Java et TypeScript se fixe à partir des premiers écarts mesurés.

## Points de départ dans le Java
Dossier `WWIDesigner/src/main/com/wwidesigner` : `modelling/WhistleCalculator.java`, `modelling/WhistleEvaluator.java`, `note/`, `optimization/`.
Le calcul utilise Apache Commons Math. L'interface (JIDE) n'est pas reprise.

## Cas d'essai
Low whistle en RÉ, cotes de Guido Gonzato, "The Low-Tech Whistle", p. 14 (mm).
Diamètre intérieur 22, biseau-pied 544, fenêtre 8 x 12 à 14.
Trous (position / diamètre) : 245/9, 282/10, 322/9, 375/8, 406/12, 450/9.
Low whistle en DO, même source, p. 15 (mm).
Diamètre intérieur 22, biseau-pied 614, fenêtre 8 x 12 à 14.
Trous (position / diamètre) : 284/9, 325/10, 367/9, 427/9, 463/13, 511/9.
Points de départ, pas vérités de référence. Ce sont des flûtes construites et accordées à l'oreille : ils servent à contrôler l'accord prédit par le modèle porté. Le seuil d'écart acceptable se fixe après les premiers calculs.
Le guide ne contient aucun modèle de calcul : il ne remplace pas le portage de WIDesigner (décision du 13/12/2026).
