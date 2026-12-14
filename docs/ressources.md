# Ressources externes : whistles et low whistles

Pages consultées le 13/12/2026. Cotes en mm, recopiées des sources, sans conversion.
Ces liens servent de référence. Ils ne remplacent pas le Java (voir `CLAUDE.md`).
Avant toute reprise de code, de fichier ou de figure, vérifier la licence.

## 1. Données mesurées sur des instruments réels

Les plus utiles pour contrôler le moteur. Fichiers déjà présents dans `reference/WWIDesigner`, dossier `WWIDesigner/releases/2/WhistleStudy/` (commit 786ca5b).

| Instrument | Géométrie | Fréquences min et max mesurées |
|---|---|---|
| Whistle PVC, RÉ aigu, 6 trous, avec cale sous la fenêtre | `instruments/SamplePVC-Whistle.xml` | `tunings/SamplePVC-tuning.xml` |
| Feadog Mk 1, RÉ aigu, non retouché | `instruments/FeadogMk1.xml` | `tunings/FeadogMk1-tuning.xml` |

Licence : le dépôt contient le texte de la GPL 3. Les XML sans mention propre : couverture supposée, [INCERTAIN].
Aucun jeu équivalent (géométrie complète et fréquences mesurées) n'a été trouvé pour un low whistle.

## 2. Low whistles construits

Aucune de ces sources ne donne l'écart mesuré en cents. « Testé » veut dire : joué par son auteur.

### 2.1 Guido Gonzato, « The Low-Tech Whistle »

- Guide : <https://www.guidogonzato.it/whistle/> (mis à jour le 03/10/2016), PDF : <https://www.guidogonzato.it/whistle/LowTechWhistle.pdf>
- Licence : CC BY-NC-ND 3.0. La page dit aussi que les informations sont utilisables librement. Ne copier ni texte ni figure.
- Diamètre intérieur 22, fenêtre 8 x 12 à 14. Positions mesurées depuis le biseau. Trous du haut vers le bas, position / diamètre.

| Tonalité | Page | Biseau-pied | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|
| FA | 14 | 452 | 195/9 | 225/10 | 260/9 | 302/8 | 330/12 | 366/9 |
| MI | 14 | 484 | 213/8 | 244/10 | 280/9 | 326/8 | 357/12 | 394/9 |
| MI bémol | 14 | 514 | 226/8 | 261/10 | 299/9 | 349/8 | 380/12 | 423/9 |
| RÉ | 14 | 544 | 245/9 | 282/10 | 322/9 | 375/8 | 406/12 | 450/9 |
| DO | 15 | 614 | 284/9 | 325/10 | 367/9 | 427/9 | 463/13 | 511/9 |

L'auteur prévient que ces cotes varient avec le tube et la fenêtre. La page 13 donne les whistles alto (LA, LA bémol, SOL).

### 2.2 Retours de constructeurs (forum Chiff & Fipple)

**Low D en gaine électrique noire, diamètre extérieur 25** ([fil 95488](https://www.chiffandfipple.com/t/making-a-pvc-whistle/95488), 2016)
- Longueur totale 580, tête de 30, fenêtre notée « 12 de large par 10 de haut ».
- Trous depuis le biseau : 242/7,5 ; 278/10 ; 317/10 ; 372/7,5 ; 404/11 ; 445/9.
- Résultat rapporté : un bon whistle. Justesse non précisée. Diamètre intérieur non donné.

**Low D en CPVC 1 pouce, d'après Gonzato** ([fil 85928](https://www.chiffandfipple.com/t/diy-low-tech-low-d-questions/85928), 2013)
- Environ 5 mm plus court que le plan, trous décalés de 2 à 4 mm.
- Résultat rapporté : il joue. Octaves mal équilibrées, biseau à refaire. Succès partiel.

**Low C en PVC, diamètres 21 / 25** ([fil 14285](https://www.chiffandfipple.com/t/hole-spacing-for-low-c-in-pvc/14285), 2003)
- Positions en % de la distance fenêtre-pied, mesurée depuis le milieu de la fenêtre : 43, 50, 58, 68, 73, 83.
- Donné par un répondant qui dit ses propres flûtes justes. Diamètres non donnés.

## 3. Outils

| Outil | Intérêt | Licence | État |
|---|---|---|---|
| [WIDesigner](https://github.com/edwardkort/WWIDesigner), [wiki](https://github.com/edwardkort/WWIDesigner/wiki) | Source de vérité du projet | GPL (voir `docs/analyse-java.md`) | En ligne |
| [TWJCalc](https://sourceforge.net/projects/twjcalc/), [algorithme](https://twjcalc.sourceforge.net/2.03/UserGuide/Calculations.html) | Positions de trous, méthodes TWCalc et Flutomat. Approximations selon l'auteur | GPL 2 et GPL 3 | Dernière mise à jour 2012 |
| [OpenWInD](https://pypi.org/project/openwind/), [doc](https://files.inria.fr/openwind/docs) | Simulation acoustique générale (Inria, Python). Recoupement possible. Modélisation d'un bec de whistle non vérifiée | GPL 3 | Version 0.12.4, 05/2026 |
| [Éditeur de géométrie](https://instrumentworkshop.com/editor) ([annonce](https://www.chiffandfipple.com/t/a-new-whistle-geometry-editor/150454)) | Dessin de whistles. Pas de calcul acoustique à l'annonce (08/2026). Non essayé | Non indiquée | En développement |
| [ephetic/whistle](https://github.com/ephetic/whistle) | Whistle paramétrique OpenSCAD (impression 3D) | Aucune : ne rien reprendre | En ligne |
| [Whistle CCRMA](https://ccrma.stanford.edu/musicmaker/whistle) | Becs OpenSCAD et STL pour tubes PVC 15 mm et 1/2 pouce | Non indiquée | En ligne |

Liens morts : TWCalc (`tinwhistles.us`) et le calculateur Flutomat d'origine (`cwo.com/~ph_kosel`).

## 4. Théorie

- [Bibliographie de WIDesigner](https://github.com/edwardkort/WWIDesigner/wiki/Bibliography) : point d'entrée. Trous (Lefebvre et Scavone), plage de jeu du sifflet (Auvray et al., JASA 131, 2012), propriétés de l'air.

## 5. Pistes non vérifiées

Pages qui refusent la lecture automatique ou ne répondent pas. À ouvrir dans un navigateur.

- [Low D imprimé en 3D (Printables)](https://www.printables.com/model/1126536-low-d-whistle)
- [Modèle MakerWorld 1148484](https://makerworld.com/en/models/1148484)
- [Low D en aluminium (Instructables)](https://www.instructables.com/Aluminium-Irish-Low-Whistle/)
- [Low D, Dennis Havlena](http://www.dennishavlena.com/low-d.htm)
