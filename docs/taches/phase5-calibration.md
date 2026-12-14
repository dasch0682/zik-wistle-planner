# Phase 5, tâche 8 : interface de la calibration

Date : 14/12/2026. Moteur et `src/ui/plate/` non touchés. Rien de committé.

## Fichiers
- Nouveau `src/ui/CalibratePanel.svelte` : choix (fenêtre, beta, combiné), tableau des fréquences mesurées par note (min et max, champ vide = non mesurée, colonne inutilisée grisée et désactivée), Lancer, Arrêter (`terminate()`, E1), progression, résultat, Appliquer, Revenir.
- Nouveau `src/ui/calibrateWorker.ts` : appelle `calibrate`, renvoie progression, résultat ou erreur.
- `src/ui/OptimizePanel.svelte` : avertissement de borne (E4).
- `src/ui/App.svelte` : panneau sous l'optimisation, classe `calibrate` masquée à l'impression.
- `src/ui/i18n.ts` : textes FR et EN.

## Comportement
- Résultat : hauteur de fenêtre et beta avant/après (lus de la façade ; « avant » figé au lancement), écart avant/après (cents², façade), évaluations, tableau par note : fréquence mesurée, prédite avant, prédite après (Hz), pour min et/ou max selon le choix. Pas d'écart en cents calculé dans l'interface.
- Bornes du moteur affichées (`defaultCalibrationBounds`), non modifiables dans cette version.
- Lancer inactif sans mesure utile au choix ou avec une mesure <= 0. Résultat périmé si cotes, accord, air ou mesures changent.
- Appliquer : n'écrit que le paramètre calibré (fenêtre et/ou beta). Origine : `Origin` = plan | hypothese | saisie | calcul, pas d'origine « mesure ». Rien ajouté au moteur ; les valeurs sont marquées « calcul » (dit à l'écran). Arrondi : fenêtre 0,01 mm, beta 0,001 (choix de l'interface, dit à l'écran, à confirmer).
- Avertissement E4 : après une optimisation réussie et non périmée, une ligne par valeur à 0,01 mm près d'une borne (diamètre, écart entre trous, longueur). Valeurs recalculées depuis le design résultat avec la disposition de `HolePositionObjectiveFunction.getGeometryPoint` (écart i = trou i+1 moins trou i ; dernier = pied moins dernier trou). Seuil 0,01 mm provisoire.

## Mesures de test
Pas des mesures : fmin/fmax de `fixtures/inputs/Optimized-D-tuning.xml`, utilisées par la fixture `fixtures/java/calibration/optimized-d-WhistleCalibrationObjectiveFunction.json` (13 notes sur 17 ont des mesures). Ce sont celles d'un sifflet un octave plus haut que le plan RÉ : sur le plan RÉ, le résultat est à la borne basse (fenêtre 0,100 mm, beta 0,2000), écart 316938969,9 -> 303338911,7 en 30 évaluations. Cela démontre l'interface, pas la qualité de la calibration.

## Vérifié (Chromium headless, localhost:5174)
- Calibration combinée sur plan RÉ avec ces mesures : lancée, progression, résultat affiché, Appliquer (origines « calcul » pour fenêtre et beta), Revenir (origines « hypothèse »).
- Captures : clair 1300 px FR, sombre 1300 px FR et EN, sombre 400 px FR, clair 400 px EN (scratchpad `cal-*.png`) ; le tableau de résultat défile horizontalement sur téléphone. Lues : sombre EN et sombre téléphone FR.
- Avertissement E4 : mode « taille et position », plan RÉ, 4 lignes (diamètres des trous 2 à 5 à 16,00 mm, borne haute), capture claire FR lue.
- `npm run check` : 0 erreur. `npm test` : 678 réussis, 1 ignoré.

## Non vérifié
- Captures claire 1300 et clair 400 FR non relues image par image ; Firefox, Safari ; impression ; arrêt en cours de calibration (même code que l'optimisation, non rejoué) ; modes fenêtre seule et beta seule dans le navigateur ; avertissement E4 en EN, en modes position seule et taille seule.
- Le résultat d'un vrai jeu de mesures du RÉ n'existe pas : qualité non jugée.

## Question
Aucune bloquante. Arrondi de beta à 0,001 : à confirmer ou retirer.
