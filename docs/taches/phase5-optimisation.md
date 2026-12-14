# Phase 5, tâche 7 : interface de l'optimisation des trous

Date : 14/12/2026. Moteur et `src/ui/plate/` non touchés. Rien de committé.

## Fichiers
- Nouveau `src/ui/OptimizePanel.svelte` : mode (taille, position et longueur, les deux), bornes en mm (tableau replié, préremplies par `defaultHoleBounds`, bouton « Bornes par défaut », réinitialisées au changement de mode ou de nombre de trous), Lancer, Arrêter, progression (`<progress>` + évaluations / limite), résultat, Appliquer, Revenir aux cotes d'avant.
- Nouveau `src/ui/optimizeWorker.ts` : Worker module, appelle `optimizeHoles`, renvoie progression, résultat ou erreur.
- `src/ui/TuningTable.svelte` : colonne « Poids » (`optimizationWeight`, vide = null = 1, 0 ou négatif = note ignorée, d'après la façade). `EditableNote` gagne ce champ ; `toDesign` le transmet.
- `src/ui/App.svelte` : le panneau sous les réglages avancés, masqué à l'impression.
- `src/ui/i18n.ts` : textes FR et EN.

## Comportement
- Entrée du Worker : `$state.snapshot` du design, des bornes et de l'air (les proxys ne se clonent pas).
- Arrêter : `worker.terminate()` ; un nouveau Worker est créé à chaque lancement. Ligne discrète dans l'interface (E1 provisoire).
- Résultat : norme avant et après (cents², telle que rendue par la façade), évaluations, tableau par note (cents avant, après, fréquence prédite après). Aucun chiffre calculé dans l'interface.
- Appliquer : remplace longueur et cotes des trous, origine « calcul » seulement pour les valeurs qui changent. Désactivé si le résultat est périmé (cotes, accord, air ou bornes modifiés depuis) ou en échec. Revenir : restaure valeurs et origines d'avant.
- Arrondi à 0,01 mm à l'application (choix de l'interface, signalé à l'écran). Le moteur n'arrondit pas.

## Vérifié
- `npm run check` : 0 erreur. `npm test` : 678 réussis, 1 ignoré. `vite build` : le Worker est empaqueté (90 kB), construit dans un dossier temporaire.
- Chromium headless (CDP) sur `localhost:5174`, plan RÉ, mode « les deux », bornes `lowWhistle` : optimisation complète, 446 évaluations, écart 15773,3 -> 3517,3 ; progression visible (75 évaluations vues, limite 80000) ; Arrêter en cours de calcul : message « Calcul arrêté », cotes inchangées, Lancer à nouveau possible, calcul complet ensuite ; Appliquer : longueur 544 -> 546,03, 12 cotes de trous en origine « calcul », 8 planches redessinées ; Revenir : cotes et origines d'avant.
- Captures : clair 1300 px, sombre 1300 px, sombre 400 px (téléphone), toutes en FR, avec résultat. Lisibles ; le tableau de résultat défile horizontalement dans la colonne étroite du bureau.

## Non vérifié
- Anglais en capture (l'émulation de langue n'a pas pris) ; clair 400 px non relu image par image ; Firefox, Safari ; impression (règle CSS seulement) ; modes taille seule et position seule dans le navigateur ; poids modifiés dans le navigateur (le moteur les gère, testé en 7a).
- Aucune comparaison de la qualité du résultat : quatre trous finissent à la borne haute de 16 mm (diamètres 16, 16, 16, 16), ce qui peut dire que les bornes ou le modèle d'air restent à revoir. Dont acte, pas d'interprétation.

## Questions
- Aucune. E1 appliquée comme recommandé. L'arrondi à 0,01 mm est une décision d'interface : à confirmer ou retirer.

## Correction (14/12/2026) : message « calcul impossible » en mode taille
- Cause : l'interface. Les bornes étaient remises à zéro par un `$effect`, après le changement de mode. Un clic sur Lancer dans le même cycle (ou avant le rafraîchissement) envoyait les bornes de l'ancien mode (13 valeurs) avec le mode « taille » (6) ; la façade lève `RangeError` (« Bounds must give 6 values », `optimize.ts` l. 88-94), le Worker renvoie `invalid`. Reproduit par script, pas à la main. Le moteur est correct.
- Corrections dans `OptimizePanel.svelte` : bornes remises par défaut tout de suite dans le gestionnaire du changement de mode ; Lancer inactif tant que le nombre de bornes ne correspond pas au mode ; le message du Worker est maintenant affiché après le texte `invalid`.
- Vérifié dans Chromium, interface EN, plan RÉ, bornes par défaut, jusqu'au résultat : taille (écart 15773,3 -> 8175,8 ; 164 évaluations), position (-> 9325,8 ; 557), les deux (-> 3517,3 ; 446). Capture EN sombre lue (position). `npm test` et `npm run check` verts.
- Constat, non interprété : l'écart après reste élevé en modes taille et position seuls.
