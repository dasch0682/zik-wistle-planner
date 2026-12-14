# Modèle acoustique et numérique du whistle (WIDesigner v2.6.0)

État : phase 1, rédigé le 13/12/2026. Source : commit `786ca5b35443cb3c1a14c6f4117b87345aa94d64` (voir `docs/analyse-java.md`).

Conventions de ce document :
- R = `reference/WWIDesigner/WWIDesigner/src/main/com/wwidesigner`. Les références sont `Fichier l. N`.
- Tous les nombres viennent du code cité. Rien n'est arrondi.
- [INCERTAIN] marque ce qui reste ambigu après lecture du code concerné ; la raison est donnée sur place. Les questions qui en découlent sont dans `docs/questions.md`.
- Notation : f fréquence (Hz) ; k = 2πf/c nombre d'onde (rad/m) ; ρ densité (kg/m³) ; c célérité (m/s) ; j unité imaginaire ; Z impédance acoustique (kg/(m⁴·s) = Pa·s/m³) ; r rayon (m).

---

## 1. Unités et conventions internes

- **Calcul en mètres.** Le XML est dans l'unité `lengthType` (mm, cm, m, in, ft). `InstrumentCalculator` appelle `instrument.convertToMetres()` puis `updateComponents()` à chaque `setInstrument` (`R/modelling/InstrumentCalculator.java` l. 96-98, 133-138). Multiplicateurs : `R/util/Constants.java` l. 37-59 (mm → 0.001, cm → 0.01, in → 0.0254, ft → 0.3048). Après optimisation, retour à l'unité d'origine (`Instrument.convertToLengthType`, `R/geometry/Instrument.java` l. 280-292).
- Fréquences en Hz ; pression de l'air en kPa (entrée de `PhysicalParameters`) ; température en °C (ou °F converti) ; humidité relative en % ; CO2 en fraction molaire (mol/mol).
- Impédances en kg/(m⁴·s). Vecteur d'état [P, U] : P pression, U débit volumique. Seul le rapport P/U compte.
- Positions : axe de la perce, origine arbitraire, croissant vers le pied (`Instrument.xsd` l. 107-112). Dans les exemples whistle, `mouthpiece/position` = 0 = biseau (« splitting edge », `Instrument.xsd` l. 172-174) : les positions de trous sont donc mesurées depuis le biseau.
- Ordre des trous dans un doigté : `openHole[i]` correspond au i-ème trou trié par position croissante (du haut vers le pied). Voir §4.
- Longueur de gain : `gainFactor` est en 1/longueur ; il est divisé par le multiplicateur lors des conversions (`R/geometry/Mouthpiece.java` l. 368-372).

## 2. Paramètres physiques de l'air (`R/util/PhysicalParameters.java`)

Entrées : T (°C), p (kPa), HR (%), xCO2 (mol/mol). Constructeur par défaut : 72 °F, 101.325 kPa, 45 %, 0.000390 (l. 79-87). °F → °C : (T + 40)·5/9 − 40 (l. 102).

Constantes (l. 73-77) : R = 8.314472 J/(mol·K) ; Ma0 = 28.960745 ; Mco2 = 44.0100 ; Mo2 = 31.9988 ; Mv = 18.01527 (kg/kmol).

Calcul (`setProperties`, l. 118-205), avec K = T + 273.15 et p_Pa = 1000·p :
1. Facteur d'amplification : f_e = 1.00062 + 3.14e-5·p + 5.6e-7·T² (l. 128).
2. Pression de vapeur saturante (kPa) : Psv = 0.001·exp(1.2378847e-5·K² − 1.9121316e-2·K + 33.93711047 − 6.3431645e3/K) (l. 130-131).
3. Fraction molaire de vapeur : xv = 0.01·HR·f_e·Psv/p (l. 133).
4. Compressibilité Zc (l. 135-141) : 1 − (p_Pa/K)·(1.58123e-6 − 2.9331e-8·T + 1.1043e-10·T² + (5.707e-6 − 2.051e-8·T)·xv + (1.9898e-4 − 2.376e-6·T)·xv²) + (p_Pa/K)²·(1.83e-11 − 0.765e-8·xv²).
5. Masses molaires : Ma = Ma0 + (Mco2 − Mo2)·xCO2 ; M = (1 − xv)·Ma + xv·Mv (l. 143-145). Ra = R/(0.001·M) J/(kg·K) (l. 147). qv = xv·Mv/M ; qco2 = xCO2·Mco2/M (l. 149-151).
6. **Densité** : ρ = p·1e3/(Zc·Ra·K) kg/m³ (l. 153).
7. **Viscosité dynamique** (Pa·s) : η_air = 1.4592e-6·K^1.5/(K + 109.10) (l. 159) ; η_v = 8.058131868e-6 + 4.000549451e-8·T (l. 162) ; mélange avec φAV, φVA (l. 163-170).
8. Chaleur spécifique cp (J/(kg·K)) : polynômes air, vapeur, CO2 pondérés par les fractions massiques (l. 176-180). **γ** = cp/(cp − Ra) (l. 182).
9. Conductivité thermique κ (W/(m·K)) : l. 187-191. Nombre de Prandtl Pr = η·cp/κ (l. 194).
10. **Célérité** : c = √(γ·Zc·Ra·K) m/s (l. 196).
11. Constante de pertes : α_c = √(η/(2ρc))·(1 + (γ − 1)/√Pr) (l. 201-202), en √m. (`mEpsilonConstant`, l. 198-200, n'est pas utilisé par le whistle.)
12. k à 1 Hz : 2π/c (l. 204). `calcWaveNumber(f)` = f·2π/c (l. 366-369) ; `calcFrequency(k)` = k·c/(2π) (l. 376-379).
13. **Impédance caractéristique** : Z0(r) = ρc/(πr²) (l. 288-292).

Valeurs utilisées par le whistle (tranché par la lecture) :
- Constructeur `WhistleStudyModel` : 27 °C, 98.4 kPa, 100 %, xCO2 = 0.04 mol/mol (`R/gui/WhistleStudyModel.java` l. 150-151). Utilisées seulement hors interface ; les tests Java les réimposent (`src/test/.../WhistleOptimizationTest.java` l. 35, 69, 106, 128).
- Dans l'interface, toujours écrasées par les préférences : `StudyView` appelle `setPreferences` juste après avoir créé le modèle d'étude (`R/gui/StudyView.java` l. 155-160), et `OptimizationPreferences` le refait à chaque validation (l. 287-303). `StudyModel.setPreferences` : T (°C), p (kPa), HR (%), xCO2 = ppm·1e-6 (`R/gui/StudyModel.java` l. 1184-1198). Défauts : 20 °C, 101.325 kPa, 45 %, 390 ppm (`R/gui/OptimizationPreferences.java` l. 56-59) ; saisie CO2 limitée à 0–100000 ppm (l. 341-345).
- Les deux jeux diffèrent fortement par xCO2 (0.04 contre 0.00039 mol/mol), donc par Ma (l. 143) et par c. Le choix est une décision : `docs/questions.md` A2.

`SimplePhysicalParameters` (formule de Cramer, HR fixée à 0.45) ne sert qu'au NAF : à ne pas porter pour le whistle.

## 3. Construction de la géométrie (`Instrument.updateComponents`, `R/geometry/Instrument.java` l. 387-428)

1. Trier les points de perce par position.
2. `processMouthpiece` (l. 451-489) : créer les sections jusqu'à la position de l'embouchure, interpoler le diamètre à cette position (devient `mouthpiece.boreDiameter`), puis déplacer toutes les sections dont l'extrémité droite est ≤ position de l'embouchure dans `mouthpiece.headspace` (du haut vers le bas).
3. `processTermination` (l. 443-449) : la terminaison prend position et diamètre du dernier point de perce.
4. Pour chaque trou trié par position : créer les sections jusqu'au trou, interpoler le diamètre de perce au trou (`processPosition`, l. 491-537 : linéaire entre les deux points encadrants ; moyenne si section de longueur nulle), ajouter le trou aux composants.
5. Créer les sections restantes jusqu'au bout.
6. `addSection` (l. 565-585) : longueur = différence de positions ; si nulle, remplacée par `Tube.MINIMUM_CONE_LENGTH` = 0.00001 m (`R/geometry/calculation/Tube.java` l. 34) et le point droit est décalé d'autant. Rayons = diamètres / 2.

Résultat : `components` = sections et trous sous l'embouchure, triés par position croissante.

## 4. Chaîne de calcul de l'impédance d'entrée (`DefaultInstrumentCalculator.calcInputStateVector`, `R/modelling/DefaultInstrumentCalculator.java` l. 75-114)

1. k = 2πf/c.
2. Terminaison : bout ouvert sauf si `fingering.openEnd == false` (l. 84-88). `sv = terminationCalculator.calcStateVector(...)` (l. 89-90).
3. Parcours des composants **du pied vers l'embouchure** (indice décroissant, l. 92-109) :
   - section : `tm = Tube.calcConeMatrix(k, L, r_gauche, r_droite)` ;
   - trou : `tm = holeCalculator.calcTransferMatrix(trou, openHole[idx], k)`, avec idx qui part de `openHole.size() − 1` et décroît à chaque trou rencontré (l. 78, 105). Donc `openHole[0]` = trou le plus haut.
   - `sv = tm · sv` (l. 108). Produit matrice × vecteur : `R/math/TransferMatrix.java` l. 86-90.
4. Embouchure : `sv = mouthpieceCalculator.calcStateVector(sv, mouthpiece, k)` (l. 110).
5. **calcZ(f, fingering) = P/U** du vecteur final (l. 136-139 ; `StateVector.getImpedance`, `R/math/StateVector.java` l. 102-105).
6. Réflectance (non utilisée par le whistle) : (P − Z0·U)/(P + Z0·U), Z0 au rayon de l'embouchure (l. 117-125 ; `StateVector` l. 120-124).

Vecteurs d'état utiles (`R/math/StateVector.java`) :
- À partir d'une impédance Z : P = Z/(1+Z), U = 1/(1+Z) ; si Re(Z) = +∞ : (1, 0) ; si −∞ : (−1, 0) (l. 58-78).
- Bout fermé : (1, 0) (l. 92-96). Bout ouvert idéal : (0, 1) (l. 83-87).
- Parallèle : U' = P1·U2 + P2·U1, P' = P1·P2 (l. 143-148), soit 1/Z' = 1/Z1 + 1/Z2.

## 5. Composants

### 5.1 Section de perce (`R/geometry/calculation/Tube.java`, via `SimpleBoreSectionCalculator` l. 24-32)

Convention : source = côté embouchure (r_S, gauche), charge = côté pied (r_L, droite). [P,U]_source = T · [P,U]_charge.

**Cylindre** (`calcCylinderMatrix`, l. 159-170), appelé si r_S == r_L (l. 186-189) :
- Zc = Z0(r).
- ε = α_c/(r·√k) (sans dimension).
- ΓL = (ε + j(1 + ε))·k·L.
- T = [[cosh ΓL, Zc·sinh ΓL], [sinh ΓL / Zc, cosh ΓL]].

**Cône** (`calcConeMatrix`, l. 181-238) :
- α0 = α_c/√k.
- ε = α0/(r_L − r_S)·ln(r_L/r_S) ; si |r_L − r_S| ≤ 0.00001·r_S : ε = α0/r_L (l. 192-203).
- k̄ = k·(1 + ε − jε) ; k̄L = k̄·L, avec L remplacé par 0.00001 m si L < `MINIMUM_CONE_LENGTH` (l. 204-215).
- cot_in = ((r_L − r_S)/r_S)/k̄L ; cot_out = ((r_L − r_S)/r_L)/k̄L (l. 218-221).
- A = (r_L/r_S)·cos k̄L − sin k̄L·cot_in
- B = j·sin k̄L·Z0(r_L)·(r_L/r_S)
- C = j·(r_L/(r_S·Z0(r_S)))·[sin k̄L·(cot_out·cot_in + 1) + cos k̄L·(cot_out − cot_in)]
- D = (r_S/r_L)·cos k̄L + sin k̄L·cot_out (l. 227-233).

### 5.2 Trou latéral (`R/geometry/calculation/DefaultHoleCalculator.java`, `calcTransferMatrix` l. 191-318)

Référence citée dans le code : Lefebvre et Scavone, JASA 131(4), 2012. Le numéro d'équation est celui du commentaire Java.

Réglages du whistle (constructeur sans argument, l. 59-64) : holeSizeMult = 1.0, fingerAdjustment = 0.010 m (`DEFAULT_FINGER_ADJ`, l. 52), isPlugged = false.

Grandeurs (m) : b = holeSizeMult·diamètre/2 ; a = diamètre de perce au trou / 2 ; t = `height` (épaisseur de paroi) ; δ = b/a ; Z0h = Z0(b) (l. 194-202).
- tm = 0.125·b·δ·(1 + 0.207·δ³) (éq. 8, l. 205).
- te = t + tm (l. 210).
- ti0 = b·(0.822 + δ(−0.095 + δ(−1.566 + δ(2.138 + δ(−1.640 + 0.502δ))))) (éq. 31, l. 212-216).

**Trou ouvert** (l. 220-254), avec kb = k·b, ka = k·a :
- ta = (−0.35 + 0.06·tanh(2.7·t/b))·b·δ² (éq. 33).
- ti = ti0·(1 + (1 − 4.56δ + 6.55δ²)·ka·(0.17 + ka(0.92 + ka(0.16 − 0.29ka)))) (éq. 31 × 32).
- Rr = 0.25·kb² (résistance de rayonnement normalisée).
- tr = b·(0.822 − 0.47·(b/(a + t))^0.8) (éq. 11).
- kt = k·ti + tan(k·(te + tr)).
- Ys = 1/(Z0h·(Rr + j·kt)).

**Trou bouché** (`isPlugged`, l. 255-260) : ta = 0, Ys = 0. Non utilisé par le whistle.

**Trou fermé au doigt** (pas de clé, l. 261-291) :
- ta = (−0.20 − 0.10·tanh(2.4·t/b))·b·δ² (éq. 34, constantes révisées).
- tf = b²/fingerAdjustment si fingerAdjustment > 0, sinon 0 (m).
- Ys = j·tan(k(te − tf))/(Z0h·(1 − k·ti0·tan(k(te − tf)))).

**Trou fermé par une clé** (l. 292-301) : ta = (−0.12 − 0.17·tanh(2.4t/b))·b·δ², Ys = j·tan(k·te)/(Z0h·(1 − k·ti0·tan(k·te))). Hors périmètre whistle.

**Matrice** (l. 306-313) : Za = j·Z0h·δ²·k·ta ; A = 1 + Za·Ys/2 ; B = Za·(1 + Za·Ys/4) ; C = Ys ; D = A.

`calcTransferMatrix_2010` (l. 109-178) est une ancienne version non appelée.

### 5.3 Terminaison non bridée (`R/geometry/calculation/UnflangedEndCalculator.java` l. 23-33, `Tube.calcZload` l. 65-72)

- Bout fermé (`openEnd == false`) : `StateVector.ClosedEnd()` = (1, 0).
- Bout ouvert : r = diamètre de la terminaison / 2, ka = k·r :
  Z = Z0(r)·[ka²·(0.2499 + 0.05221·ka²) + j·ka·(0.6133 + 0.0381·ka²)] / (1 + ka²·(0.1514 + 0.05221·ka²)).
  Source citée : Silva et al., arXiv:0811.3625. Vecteur d'état = `StateVector(Z)`.
- `flangeDiameter` n'est pas utilisé.

### 5.4 Embouchure fipple (`R/geometry/calculation/SimpleFippleMouthpieceCalculator.java`)

**Ordre** (`calcStateVector`, l. 78-98) :
1. Si le headspace (sections au-dessus du biseau) n'est pas vide : sv_bore ← sv_bore ∥ sv_headspace (l. 85-93).
2. sv ← [[1, Zw], [0, 1]]·sv (l. 75, 95-96) : la fenêtre est **en série**. Donc Z_entrée = Zw + (Z_bore ∥ Z_headspace).

**Headspace** (`calcHeadspace_transmission`, l. 172-188) : part d'un bout fermé (1, 0) au sommet, puis multiplie par `calcConeMatrix(k, L, r_droite, r_gauche)` pour chaque section, de la plus haute à la plus basse (source = côté biseau). Modèle de compliance (l. 198-205) non utilisé.

**Impédance de fenêtre** `calcZ` (l. 107-143) :
- s = √(windowLength·windowWidth) (m) (l. 111-112).
- h = windowHeight si présent ; sinon windwayHeight ; sinon 0.001 m (l. 114-126).
- Xw = ρ·f/s·(4.30 + 2.87·h/s) (l. 127-128). Unité : kg/(m⁴·s).
- Rw = Tube.calcR(f, r_bouche) + ρ·0.0184·√f·h/s³ (l. 138-141), r_bouche = diamètre de perce à l'embouchure / 2.
  - Tube.calcR (l. 101-106) : Z0(r)·ka²·(0.5 + 0.1053·ka²)/(1 + ka²·(0.358 + 0.1053·ka²)).
  - Unités, tranchées par analyse dimensionnelle de la formule : Rw doit être en kg/(m⁴·s) ; ρ·√f·h/s³ est en kg·m⁻⁵·s⁻¹ᐟ² ; donc 0.0184 est en m·s⁻¹ᐟ² (racine d'une grandeur en m²/s, comme une viscosité cinématique). Les longueurs étant en mètres à ce stade (§1), la valeur n'est valable qu'en SI. De même 4.30 et 2.87 sont sans dimension (ρ·f/s est déjà en kg/(m⁴·s)).
  - Origine de la valeur 0.0184 [INCERTAIN] : le code dit seulement « Reactance modeled from measurements of real whistles » (l. 110) et « Resistance modeled as radiation resistance from end of bore, plus short cylindrical tube with same area as window » (l. 136-137). Aucune référence d'article, aucun test ne vise cette constante ; elle n'apparaît ailleurs que dans `FluteMouthpieceCalculator` l. 115, recopiée (commentaire l. 97-98). `calcZ_old` (l. 145-162) modélise la fenêtre comme un tube bridé de rayon √(L·W/π) et de longueur windowHeight, sans constante ajustée : il ne permet pas de retrouver 0.0184. Le clone est superficiel (`.git/shallow`), l'historique n'est pas disponible. Voir `docs/questions.md` D1.
- Zw = Rw + j·Xw.
- Des variantes commentées (constantes 5.34, 2.24, 3.13 avec bladeHeight ; 5.851) ne sont pas actives (l. 129-134).

`windowLength` sert aussi de longueur de jet (`Mouthpiece.getAirstreamLength`, `R/geometry/Mouthpiece.java` l. 351-363).

### 5.5 Gain de boucle et beta

- `gainFactor` G0 (1/m), calculé à chaque `setBeta` / `setFipple` (`R/geometry/Mouthpiece.java` l. 94-129) :
  G0 = 8·hw·√(2·hw/Lw)·exp(β·Lw/hw)/(Lw·Ww), avec hw = windwayHeight, Lw = windowLength, Ww = windowWidth ; β = 0.35 si beta absent (l. 98-102). Si windwayHeight absent : G0 = null.
- Gain (`DefaultInstrumentCalculator.calcGain`, l. 142-154) : G = G0·f·ρ/|Z| (sans dimension) ; G = 1 si G0 = null. Référence citée : Auvray, 2012.
- Conséquence : dans la plage de jeu, beta et windwayHeight n'agissent que sur fmin, pas sur fmax (§6.1 ; windowHeight renseigné, §5.4). Mais `LinearVInstrumentTuner` calcule la vitesse de jet nominale à partir de fmin (note basse et note haute, §6.3) : la fréquence prédite, donc l'accord prédit, dépend aussi de beta.

## 6. Prédiction de la fréquence jouée

### 6.1 `PlayingRange` (`R/modelling/PlayingRange.java`)

Constantes (l. 55-68) : SearchBoundRatio = 2.0 ; PreferredSolutionRatio = 1.12 ; Granularity = 0.012 ; MinimumGain = 1.0.
Outils (l. 269-270) : `BrentSolver()` de commons-math3 ; `BrentOptimizer(0.0001, 0.0001)` (relative, absolue). Les précisions par défaut de `BrentSolver()` sont fixées dans la bibliothèque, dont le source n'est pas dans le dépôt (seulement `commons-math3-3.6.1.jar`) [INCERTAIN]. Voir `docs/questions.md` B2.

Fonctions dont on cherche le zéro (l. 92-194) : réactance Im(Z) − x0 ; gain G − 1 ; rapport Im(Z)/Re(Z) − r0.

**Recherche d'un crochet** `findBracket(f0, g)` (l. 413-492). Pas = f0·Granularity. On cherche [f1, f2] avec g(f1) < 0 < g(f2), donc une racine à pente positive.
- Si g(f0) = 0 exactement : f ← 0.999·f (l. 422-429).
- Si g(f0) < 0 : recherche vers le haut jusqu'à 2·f0 (`findBracketAbove`, l. 286-333). Si rien, ou si f2 > 1.12·f0 : recherche aussi vers le bas jusqu'à f0/2 (si rien en haut) ou f0²/f2 (`findBracketBelow`, l. 348-395) ; si trouvé en bas, on le prend. Sinon le crochet du haut, ou exception `NoPlayingRange`.
- Si g(f0) > 0 : symétrique, vers le bas d'abord (jusqu'à f0/2), puis vers le haut si rien ou si f1 < f0/1.12 (limite 2·f0 ou f0²/f1).

**fmax** = `findXZero(f0)` : crochet sur Im(Z), puis Brent, 50 évaluations max (l. 501-518).
**fnom** (LinearV) = `findZRatio(f0, r0)` : crochet sur Im(Z)/Re(Z) − r0, puis Brent, 50 évaluations (l. 634-650).
**fmin** = `findFmin(fmax)` (l. 553-624) :
1. En fmax : si G < 1 → `NoPlayingRange`.
2. Descendre par pas de fmax·0.012 tant que G ≥ 1 et que Im(Z)/Re(Z) décroît ; échec si f < fmax/2.
3. Si G < 1 au point bas : f_gain = racine de G − 1 entre ce point et fmax (Brent, 50 évaluations) ; sinon f_gain = point bas.
4. f_ratio = minimum de Im(Z)/Re(Z) entre le point bas et fmax (BrentOptimizer, départ au milieu, 50 évaluations).
5. fmin = max(f_ratio, f_gain).

### 6.2 `SimpleInstrumentTuner` (`R/modelling/SimpleInstrumentTuner.java` l. 33-48)

Fréquence prédite = `findXZero(f_cible)` : zéro de réactance (pente positive) le plus proche de la fréquence nominale. Renvoie null sans fréquence nominale ou sans plage de jeu. Non utilisé par le câblage whistle, mais tuner par défaut de `CentDeviationEvaluator(calculator)`.

### 6.3 `LinearVInstrumentTuner` (`R/modelling/LinearVInstrumentTuner.java`) — tuner du whistle

**Fractions selon blowingLevel** (l. 60-67, 98-132) :
- BottomFractions[0..10] = {0.35, 0.35, 0.30, 0.30, 0.25, 0.25, 0.20, 0.15, 0.10, 0.10, 0.05}
- TopFractions[0..10] = {0.80, 0.85, 0.90, 0.95, 0.90, 0.95, 0.95, 0.95, 0.95, 0.99, 0.99}
- level < 0 : Bottom = 0.20, Top = 0.99 ; level > 10 : Bottom = 0.05, Top = 0.30.
- Défaut : level 5 (l. 76-79), soit 0.25 / 0.95.

**Vitesse de jet** `velocity(f, Lw, Z)` (l. 143-159) : St = 0.26 − 0.037·Im(Z)/Re(Z), bornée à [0.13, 0.75] ; v = f·Lw/St (m/s).
**Rapport attendu** `zRatio(f, Lw, v)` = (0.26 − f·Lw/v)/0.037 (l. 168-171).

**Calage du profil** `setFingering(cibles)` (l. 179-291), relancé à chaque `setTuning`, `setCalculator`, `setParams` (l. 306-340) — donc à chaque évaluation de l'erreur, avec la géométrie courante :
1. Parmi les doigtés de poids > 0 : f_bas = plus petite fréquence nominale (ou fmax à défaut), f_haut = plus grande, avec leurs doigtés.
2. Note basse : fmax = findXZero(f_bas), fmin = findFmin(fmax) ; v_max = velocity(fmax), v_min = velocity(fmin) ; v_bas = v_max − Bottom·(v_max − v_min) ; puis f_bas ← fmax. Si pas de plage : v_bas = f_bas·Lw/0.26 (via Z = 1) et f_bas inchangé.
3. Note haute : idem avec Top ; v_haut = v_max − Top·(v_max − v_min) ; puis f_haut ← **fmin**. Si pas de plage : v_haut = f_haut·Lw/0.26.
4. v_nom(f) = pente·f + ordonnée, droite passant par (f_bas, v_bas) et (f_haut, v_haut).

**Prédiction** `predictedFrequency` (l. 347-362) : f_c = fréquence cible (nominale, sinon fmax, sinon fmin ; `InstrumentTuner.getFrequencyTarget` l. 97-113) ; r0 = zRatio(f_c, Lw, v_nom(f_c)) ; f_prédite = findZRatio(f_c, r0). Le rapport r0 est calculé à f_c, pas à la fréquence candidate.
`predictedNote` (l. 368-407) renvoie en plus fmax et fmin de la plage.

### 6.4 `LinearXInstrumentTuner` (non utilisé par le whistle)

Même principe avec une réactance cible linéaire en f : x_bas = Bottom·Im(Z(fmin)), x_haut = Top·Im(Z(fmin)) (l. 168-196) ; fractions par interpolation (l. 73-81 ; Lo/Hi l. 56-59) ; f = findX(f_c, x_nom(f_c)).

### 6.5 Nombre de Strouhal et `predictV` (`R/modelling/WhistleCalculator.java` l. 33-117)

StrouhalZero = 0.26, StrouhalSlope = −0.037, StrouhalMax = 0.50, StrouhalMin = 0.01 (l. 34-38).
predictV(f, Z) = f·Lw/St avec St = 0.26 − 0.037·Im(Z)/Re(Z) ; si St < 0.01 : f·Lw/0.01 ; si St > 0.50 : f·Lw/0.50 ; 0 si Re(Z) = 0. Jamais appelé dans le dépôt. Les mêmes constantes 0.26 et 0.037 sont recopiées en dur dans `LinearVInstrumentTuner` (bornes différentes : 0.13 et 0.75).

## 7. Écart en cents et évaluateurs

**Cents** : `Note.cents(f1, f2)` = 1200·log2(f2/f1) (`R/note/Note.java` l. 118-121). Appel avec (cible, prédit) : positif si la note prédite est trop haute.

| Évaluateur | Erreur par doigté | Sans donnée | Échec de calcul | Réf. |
|---|---|---|---|---|
| `CentDeviationEvaluator` | cents(f_nominale, f_prédite par le tuner) | rien d'écrit, index non incrémenté (anomalie, voir `analyse-java.md` §8) | 1200 | `R/modelling/CentDeviationEvaluator.java` l. 58-91 |
| `FmaxEvaluator` | cents(fmax mesuré, fmax prédit) | 0 | 400 | `FmaxEvaluator.java` l. 57-90 |
| `FminEvaluator` | cents(fmin mesuré, fmin prédit) | 0 | 400 | `FminEvaluator.java` l. 57-90 |
| `FminmaxEvaluator` | si fmax : 4·Δmax, combiné √((4Δmax)² + (1·Δmin)²) si fmin aussi ; sinon 1·Δmin ; sinon 1·Δnominal (fréquence nominale = fréquence jouée mesurée) | 0 | 1200 | `FminmaxEvaluator.java` l. 45-47, 75-143 |
| `BellNoteEvaluator` | Im(Z(1.001·f)) si tous les trous fermés | 0 | — | `BellNoteEvaluator.java` l. 18, 44-64 |
| `WhistleEvaluator` (inutilisé) | LinearV : 100·v_cible/v_calc − 100 (%) ; LinearX : (x_cible − x_calc)/f ; sinon cents ou 400 | 0 | — | `WhistleEvaluator.java` l. 55-104 |

« Échec de calcul » : exception attrapée (y compris un `Double` null déballé quand il n'y a pas de plage de jeu). Chaque évaluateur rappelle `tuner.setTuning(...)` avant de calculer, ce qui recale le profil LinearV.
Unités : cents (Δ), sauf `BellNoteEvaluator` (kg/(m⁴·s)). La norme (§8.1) est donc en cents².

## 8. Optimisation

### 8.1 `BaseObjectiveFunction` (`R/optimization/BaseObjectiveFunction.java`)

- `value(x)` : `setGeometryPoint(x)`, vecteur d'erreur de l'évaluateur, puis norme (l. 122-128, 189-203).
- **Norme** = Σ_i w_i·e_i² avec w_i = `optimizationWeight` du doigté i, termes de poids ≤ 0 ignorés (l. 212-226). Poids absent = 1, négatif = 0 (`R/note/Fingering.java` l. 198-210).
- Défauts : optimiseur BOBYQA, 10000 évaluations max (l. 101-102).
- Point initial : géométrie courante ramenée dans les bornes (l. 265-286).
- Bornes : inversées si min > max ; si min == max, min ← min − 1e-7 (l. 461-492).
- Points d'interpolation : CMA-ES → 5 + ⌊5·ln n⌋ ; BOBYQA, multistart ou DIRECT → 2n + 1 ; sinon 1 (l. 292-310).
- Écart-type CMA-ES : 0.2·(max − min) par dimension (l. 316-331).
- Rayon de confiance initial BOBYQA (l. 360-391), avec étendue_i = max_i − min_i : min_r = min(1e-6, plus petite valeur de 0.5·étendue_i parmi les étendues > 1e-7) ; rayon = min_r si min_r > 0.1·max(étendue_i), sinon 0.1·max(étendue_i). Rayon d'arrêt = 1e-8 × rayon initial (l. 348-351).
- Pas du simplexe : 0.25 × distance à la borne la plus éloignée, ou 0.1·x si nul (l. 397-419).

### 8.2 Fonctions objectif utiles au whistle

| Fonction | Variables (m sauf mention) | Optimiseur | Max évals | Réf. |
|---|---|---|---|---|
| `HoleSizeObjectiveFunction` | diamètres, trous triés du haut vers le bas | BOBYQA (CMA-ES si 1 trou) | 20000 + (n−1)·5000 | `HoleSizeObjectiveFunction.java` l. 27-76 |
| `HolePositionObjectiveFunction` | x[0] = position du dernier point de perce ; x[i+1] = distance du trou i au trou i+1 (trous triés du haut vers le bas), le dernier terme allant au bout de la perce | BOBYQA (CMA-ES si 0 trou) | 10000 (défaut) | `HolePositionObjectiveFunction.java` l. 52-132 |
| `HoleObjectiveFunction` | positions puis diamètres (fusion) | BOBYQA | 20000 + (n−1)·5000 | `HoleObjectiveFunction.java` l. 24-46 ; `MergedObjectiveFunction.java` l. 41-105 |
| `WhistleCalibrationObjectiveFunction` | [windowHeight, beta (sans dim.)] | BOBYQA | 10000 | §9 |
| `WindowHeightObjectiveFunction` | windowHeight | Brent | 10000 | §9 |
| `BetaObjectiveFunction` | beta | Brent | 10000 | §9 |
| `BasicTaperObjectiveFunction` | x[0] = (pos point 2 − pos haut)/(longueur de perce) ; x[1] = diam. bas / diam. point 2 (sans dim.). La perce est remplacée par 3 points : haut inchangé, point 2 déplacé (diamètre gardé), nouveau point bas (position gardée, diamètre = x[1]·diam. point 2) | BOBYQA | 10000 (défaut) | `BasicTaperObjectiveFunction.java` l. 36-37, 55-103 |
| `BoreDiameterFromTopObjectiveFunction` | rapports diam(i)/diam(i+1) pour les n premiers points depuis le haut ; n = indice du plus bas point dont le nom contient « Head », sinon estimation (plus bas point intérieur au-dessus du 1er trou) ; borné à [1, nb points − 1]. Positions inchangées | BOBYQA (Brent si n = 1) | 10000 | `BoreDiameterFromTopObjectiveFunction.java` l. 64-91, 139-182, 211-247 |
| `BoreDiameterFromBottomObjectiveFunction` | rapports diam(i)/diam(i−1) pour les points sous le « haut du corps » (point nommé « Body », sinon « Head », sinon estimation) ; au moins le point du haut est inchangé | BOBYQA (Brent si 1 variable) | 10000 | `BoreDiameterFromBottomObjectiveFunction.java` l. 70-115, 127-173, 211-245 |
| `BoreSpacingFromTopObjectiveFunction` | écarts (m) entre points de perce successifs depuis le haut, pour les n premiers points (même n que FromTop) ; les bornes hautes sont réduites si leur somme + 0.0001 dépasse la place disponible | BOBYQA (Brent si n = 1) | 10000 | `BoreSpacingFromTopObjectiveFunction.java` l. 66-86, 144-205 |
| `HoleAndTaper…` | position + diamètres + BasicTaper ; longueur en `MOVE_BOTTOM` | BOBYQA | 20000 | `HoleAndTaperObjectiveFunction.java` l. 32-38 |
| `HoleAndBoreDiameterFromTop…` | position (`PRESERVE_TAPER`) + diamètres + BoreDiameterFromTop | BOBYQA | 50000 | `HoleAndBoreDiameterFromTopObjectiveFunction.java` l. 66-73 |
| `HoleAndBoreDiameterFromBottom…` | position (`MOVE_BOTTOM`) + diamètres + BoreDiameterFromBottom | BOBYQA | 50000 | `HoleAndBoreDiameterFromBottomObjectiveFunction.java` l. 67-74 |
| `HoleAndBoreSpacingFromTop…` | position (`PRESERVE_TAPER`) + diamètres + BoreSpacingFromTop | BOBYQA | 50000 | `HoleAndBoreSpacingFromTopObjectiveFunction.java` l. 47-54 |

- Positions des trous recalculées du bas vers le haut : pos_i = pos_{i+1} − x[i+1], en partant de x[0] (`HolePositionObjectiveFunction` l. 122-129).
- **Ajustement de la perce quand la longueur change** (tranché par la lecture). `BoreLengthAdjuster` délègue selon le mode (`R/optimization/BoreLengthAdjuster.java` l. 23-43). Les deux modes du whistle (`WhistleStudyModel` l. 400-408, 445-447 ; constructeurs des fusions) :
  - Commun : soit L = x[0] la nouvelle position du bout. En partant de l'avant-dernier point vers le haut, tout point de perce dont la position est ≥ L est déplacé à L − 0.00001, puis le suivant à L − 0.00002, etc., jusqu'au premier point situé au-dessus (`BoreLengthAdjusterPreserveTaper.java` l. 42-62 ; `MINIMUM_BORE_POINT_SPACING` = 0.00001 m, `BoreLengthAdjustmentInterface.java` l. 36). Ce tassement n'est jamais annulé (commentaire l. 50-54).
  - `PRESERVE_TAPER` : le diamètre du bout est recalculé à la position L, puis le point est déplacé (l. 64-68). Calcul par `BorePoint.getInterpolatedExtrapolatedBoreDiameter` (`R/geometry/BorePoint.java` l. 105-169), sur la liste où le bout est encore à l'ancienne position : interpolation linéaire entre les points qui encadrent L ; au-delà du dernier point, extrapolation linéaire à partir des deux derniers points ; position exacte d'un point : son diamètre. La conicité du dernier segment est donc conservée.
  - `MOVE_BOTTOM` : même tassement ; le bout est déplacé à L sans changer son diamètre (`BoreLengthAdjusterMoveBottom.java` l. 27-65). La conicité du dernier segment change.
  - Les autres modes (`PRESERVE_BELL`, `PRESERVE_BORE`) ne sont pas utilisés par le whistle (`BoreLengthAdjustmentInterface.java` l. 12-34).
  - Le tassement s'appuie sur `SortedPositionList`, dont l'ordre des positions égales n'est pas garanti (`analyse-java.md` §8, point 14).
- Après chaque `setGeometryPoint` : `instrument.updateComponents()`.
- `MergedObjectiveFunction` : si une seule dimension et BOBYQA, bascule sur CMA-ES (l. 49-53).
- `HoleGroups` : utilisé seulement par les fonctions « HoleGroup* », absentes du câblage whistle.
- Les optimiseurs « Global » du whistle héritent des variables de la version locale et fixent `optimizerType = DIRECTOptimizer` : `GlobalHolePosition` 30000 évaluations (l. 39-40), `GlobalHole` 40000 (l. 40-41), `GlobalHoleAndTaper` 30000 (l. 38-39), `GlobalHoleAndBoreDiameterFromBottom` 60000 (l. 52-53, 73-74). Le budget réel de DIRECT est le double (§8.3).

### 8.3 `ObjectiveFunctionOptimizer` (`R/optimization/ObjectiveFunctionOptimizer.java`)

`optimizeObjectiveFunction(objectif, type)` (l. 113-272). Une préférence d'interface peut imposer DIRECT sauf si l'objectif est univarié (`R/gui/StudyModel.java` l. 931-937).
- **Brent** (l. 163-172, 485-492) : `BrentOptimizer(1e-6, 1e-14)`, intervalle [min, max], départ x0, MaxEval = maxEvaluations.
- **BOBYQA** (l. 222-227, 494-536) : `BOBYQAOptimizer(2n+1, rayon initial, rayon d'arrêt)`, bornes simples, MaxEval = maxEvaluations. En mode deux étages (non utilisé par le whistle), premier passage avec l'évaluateur de premier étage.
- **CMA-ES** (l. 187-193, 567-588) : `CMAESOptimizer(maxEval, stopFitness = 0.0001·norme initiale, isActiveCMA = true, diagonalOnly = 0, checkFeasableCount = 0, MersenneTwister, generateStatistics = false, SimpleValueChecker(1e-6, 1e-14))`, population = §8.1, sigma = §8.1.
- **DIRECT** (l. 194-221, 590-618) : `DIRECTCOptimizer(7.0e-8)`, MaxEval = 2·maxEvaluations, valeur cible 0.001 ; puis BOBYQA depuis le meilleur point ; on garde le meilleur des deux.
- Simplex (l. 549-565, `SimpleValueChecker(1e-6, 1e-14)`, `MultiDirectionalSimplex`) et Powell (l. 538-547, `PowellOptimizer(1e-6, 1e-14)`) : disponibles, non utilisés par les fonctions objectif du whistle lues.
- **Multistart** (si un `rangeProcessor` est défini ; désactivé pour le whistle, `WhistleStudyModel` l. 424-434 commentées) : DIRECT-C(6.0e-6), BOBYQA, puis 30 départs aléatoires par défaut (`RandomRangeProcessor`, l. 288-350) ; BOBYQA par départ (Brent si 1 variable), budget partagé ; meilleur résultat retenu.
- Arrêts : critères internes des optimiseurs ci-dessus ; `TooManyEvaluationsException` attrapée : le dernier point évalué reste en place (l. 229-232). Annulation : résultat partiel conservé hors multistart.
- Statistiques : norme initiale, norme finale, rapport final/initial (l. 131, 260-264).

Générateurs de départs (`R/optimization/multistart/`) : aléatoire uniforme dans les bornes (`RandomRangeProcessor` l. 13-31, `Math.random`) ou grille de ⌈N^(1/d)⌉ points par dimension (`GridRangeProcessor` l. 34-84) ; les dimensions non variées gardent la valeur de départ.

### 8.4 À porter de commons-math3 (3.6.1)

Indispensable : `Complex` (opérations de base, sin, cos, sinh, cosh, abs) ; `BrentSolver` ; `BrentOptimizer` ; `BOBYQAOptimizer`.
Selon les décisions : `CMAESOptimizer` (+ `MersenneTwister`) pour les cas à une variable ; `SimplexOptimizer`, `PowellOptimizer` (non utilisés par le whistle).
DIRECT : code propre au projet (`R/math/DIRECTOptimizer.java` 1249 lignes, `DIRECT1Optimizer` 145, `DIRECTCOptimizer` 463, `DIRECT_L_Optimizer` 131) ; recherche globale par subdivision d'hyperrectangles (Jones, Perttunen, Stuckman 1993, cité l. 117-121). Structure et paramètres (lus, sans détailler la division) :
- Hiérarchie : `DIRECTCOptimizer` étend `DIRECT1Optimizer`, qui étend `DIRECTOptimizer`, qui étend `MultivariateOptimizer` de commons-math3 (l. 141). Le whistle n'utilise que `DIRECTCOptimizer`.
- Données : hyperrectangles rangés dans un arbre trié par (taille, valeur au centre) (`TreeMap`, l. 244-256) ; enveloppe convexe pour choisir les rectangles « potentiellement optimaux » (sélection de Jones, doublons admis, l. 241). Capacité initiale du tableau de l'enveloppe : √(MaxEval) (l. 745 ; agrandi au besoin, `checkHullLength` l. 1242).
- Constantes : `DEFAULT_X_THRESHOLD` = 1.0e-4 ; `DEFAULT_ITERATION_THRESHOLD` = 20 ; tiers = 1/3 ; `EQUAL_SIDE_TOL` = 5e-2 ; `DIAMETER_GRANULARITY` = 1.0e-13 (l. 143-148).
- Arrêt (`hasConverged`, l. 548-584) : (1) valeur cible atteinte ; sinon, une fois le meilleur rectangle plus petit que le seuil relatif x : (2) aucune division « prometteuse » et au moins n + 1 itérations sans amélioration (n = nombre de variables), ou (3) 20 itérations sans amélioration. Plus la limite MaxEval de commons-math3.
- DIRECT-1 (`DIRECT1Optimizer.java` l. 24-37, 64-145) : un hypercube est divisé sur tous ses côtés ; sinon un seul côté long, celui qui a montré la plus forte amélioration (pas de hasard).
- DIRECT-C (`DIRECTCOptimizer.java` l. 55-56, 123-165) : après `iterationInterval` = 3 itérations sans amélioration, ou au plus tard toutes les 4 × 3 = 12 itérations, une variante de sélection est jouée, dans l'ordre cyclique {2, 1, 1, 2, 1} (l. 130) ; 50 classes de distance de rayon 1.7^(i − 50) (l. 131-135). Variantes : rectangles « grands et proches » du meilleur point ou « proches en valeur » (l. 253-460).
- Appel par le whistle : `DIRECTCOptimizer(7.0e-8)` (seuil x ≈ 3⁻¹⁵ selon le commentaire, `ObjectiveFunctionOptimizer` l. 198-199), MaxEval = 2 × maxEvaluations, valeur cible 0.001 cents² (l. 608-614), puis BOBYQA (§8.3). Aucun tirage aléatoire dans DIRECT : le résultat est déterministe.
- `DIRECT_L_Optimizer` (variante « localement biaisée ») n'est pas utilisé par le whistle.

Tolérances par défaut des classes commons-math3 non fixées par WIDesigner (`BrentSolver()`, internes de `BOBYQAOptimizer`, `CMAESOptimizer`) : le source n'est pas dans le dépôt, seulement `commons-math3-3.6.1.jar` [INCERTAIN]. Voir `docs/questions.md` B2.

## 9. Calibration : ce que le Java permet

- **Grandeurs calibrables** : hauteur de fenêtre `windowHeight` et `beta`, seules ou ensemble. Rien d'autre pour le whistle (les constantes 4.30, 2.87, 0.0184, 0.26, 0.037, holeSizeMult, fingerAdjustment sont figées dans le code ; dans `src/test`, les fonctions `FippleFactor*ObjectiveFunction` visent `fippleFactor`, `fingerAdj` et `holeSizeMult` d'après leur nom, pas les constantes de la fenêtre ; non lues en détail).
- **Mesures nécessaires** : un Tuning dont les notes portent `frequencyMax` et/ou `frequencyMin` mesurés (Hz) pour chaque doigté. fmax = fréquence où Im(Z) = 0 ; fmin = bas de la plage de jeu (§6.1). Sans fmin/fmax, `FminmaxEvaluator` utilise la fréquence nominale comme fréquence jouée mesurée.
- Couplage voulu par le code : windowHeight agit surtout sur la réactance (donc fmax) ; beta seulement sur le gain (donc fmin, et par fmin sur la fréquence prédite), et seulement si `windwayHeight` est renseigné (§5.5).
- `WhistleCalibrationObjectiveFunction` (l. 41-84) + `FminmaxEvaluator` + tuner LinearV ; bornes défaut [0.0001, 0.2] – [0.020, 1.0] (`WhistleStudyModel` l. 346-353).
- `WindowHeightObjectiveFunction` (l. 23-82) + `FmaxEvaluator` ; bornes 0.0001–0.020 m. `BetaObjectiveFunction` (l. 23-60) + `FminEvaluator` ; bornes 0.2–1.0. Ces deux-là ne sont pas dans le menu (voir `analyse-java.md` §3).
- Le test `WhistleOptimizationTest.calibrationTest` impose windowHeight = 2.75 mm et beta = 0.385 avant calibrage et attend une norme finale de 3948.3 ± 1.0 (`src/test/com/wwidesigner/optimization/WhistleOptimizationTest.java` l. 115-119).

## 10. Formats XML

### 10.1 Instrument (`R/geometry/bind/Instrument.xsd`, espace de noms `http://www.wwidesigner.com/Instrument`, racine `instrument`)

Unité de toutes les longueurs : `lengthType` ∈ {mm, in, m, cm, ft} (l. 63-76).

| Champ | Obligatoire | Usage whistle |
|---|---|---|
| `name`, `description` | name oui | — |
| `mouthpiece/position` | oui | position du biseau |
| `mouthpiece/fipple/windowLength` | oui | taille effective s, longueur de jet Lw, gain |
| `mouthpiece/fipple/windowWidth` | oui | s, gain |
| `mouthpiece/fipple/fippleFactor` | non | ignoré |
| `mouthpiece/fipple/windowHeight` | non | h de la fenêtre (sinon windwayHeight, sinon 1 mm) ; calibrable |
| `mouthpiece/fipple/windwayLength` | non | ignoré |
| `mouthpiece/fipple/windwayHeight` | non | gain de boucle ; repli pour h |
| `mouthpiece/beta` | non (≥ −1) | gain de boucle ; calibrable |
| `borePoint` (*) : `name`?, `borePosition`, `boreDiameter` | ≥ 2 | perce, cônes entre points |
| `hole` (*) : `name`?, `borePosition`, `diameter`, `height`, `innerCurvatureRadius`?, `key`? | — | trou ; `height` = épaisseur de paroi ; `innerCurvatureRadius` ignoré ; `key` change le modèle fermé |
| `termination/flangeDiameter` | oui | ignoré par le whistle |

Les exemples utilisent le préfixe `ns2:` pour l'espace de noms.

### 10.2 Tuning (`R/note/bind/Tuning.xsd`, `http://www.wwidesigner.com/Tuning`, racine `tuning`)

- `name`, `comment`?, `numberOfHoles`.
- `fingering` (+) : `note` {`name`, `frequency`?, `frequencyMin`?, `frequencyMax`?} en Hz ; `openHole` (*) booléens, du trou le plus haut au plus bas ; `openEnd`? (absent = ouvert) ; `optimizationWeight`? (entier).
- Validation Java : au moins une fréquence par note, toutes > 0, nombre de `openHole` = `numberOfHoles` (`R/note/Tuning.java` l. 32-87).

### 10.3 Constraints (`R/optimization/bind/Constraints.xsd`, `http://www.wwidesigner.com/Constraints`, racine `constraints`)

- `constraintsName`, `objectiveDisplayName`, `objectiveFunctionName` (nom simple de la classe pour le whistle, comparé dans `WhistleStudyModel` l. 852-860), `numberOfHoles`.
- `constraint` (*) : `displayName`, `category`, `type` ∈ {BOOLEAN, INTEGER, DIMENSIONAL, DIMENSIONLESS}, `lowerBound`?, `upperBound`? ; borne absente = 0.
- `holeGroups`? : listes de `holeIdx`.
- Ordre des bornes = ordre des catégories à leur première apparition, puis ordre dans la catégorie (`R/optimization/Constraints.java` l. 186-221). Noms de trous : « Hole N (top) » … « Hole 1 (bottom) » (`R/optimization/Constraint.java` l. 67-87).
- Unités (tranché par la lecture) : les bornes DIMENSIONAL sont en mètres, dans le fichier comme en mémoire. La lecture XML ne convertit rien (`OptimizationBindFactory`, mappage Dozer par nom de champ, `src/main/dozerBeanMapping.xml`). `Constraint.convertBound` (`Constraint.java` l. 114-144) n'est appelé que par l'éditeur graphique : saisie convertie vers les mètres (`R/optimization/view/ConstraintsPanel.java` l. 278, 289), affichage converti depuis les mètres (l. 318-320). `WhistleStudyModel` utilise les bornes telles quelles (l. 778-786). Conforme à l'exemple `src/test/.../7-hole_broad-constraints.xml`.

## 11. Points incertains (récapitulatif)

Tranchés par la lecture (second passage, 13/12/2026) :
1. Paramètres physiques dans l'interface : les préférences s'appliquent toujours (§2). Le choix pour notre application reste une décision : `docs/questions.md` A2.
3. `BoreLengthAdjuster` : modes `PRESERVE_TAPER` et `MOVE_BOTTOM` décrits au §8.2.
4. Unités de 0.0184 : m·s⁻¹ᐟ², par analyse dimensionnelle (§5.4). Son origine reste inconnue : `docs/questions.md` D1.
5. Unités des bornes de contraintes : mètres, sans conversion à la lecture (§10.3).

Restent incertains après lecture, avec la raison :
2. Précisions par défaut de `BrentSolver` et détail de BOBYQA / CMA-ES : fixés dans commons-math3, dont le source n'est pas dans le dépôt. `docs/questions.md` B2.
6. Licence des fichiers sans en-tête et des exemples XML : `about.html` déclare tout le programme sous GPL v3+, mais aucun texte ne le dit fichier par fichier. `docs/questions.md` C2, C3.
7. (nouveau) Origine de la constante 0.0184 et des constantes 4.30 / 2.87 : aucune référence dans le code, clone sans historique. `docs/questions.md` D1.
