# U7 : parcours en trois étapes et section « Avancé » repliée (D1)

Date : 14/12/2026.

## Ce qui change
- En-tête : langue, puis nom du projet, « Enregistrer » et « Ouvrir » (JSON), puis « Reprendre le dernier projet ».
- Étape 1 « Plan et tube » : choix du plan, « Réinitialiser les cotes », cotes et trous.
- Étape 2 « Accord (facultatif) » : tonalité, tempérament, air (texte), erreurs, tableau d'accord.
- Étape 3 « Fabriquer et imprimer » : « Imprimer la fiche atelier », notes communes, planches, gabarit.
- « Avancé » (`<details>`, fermé au chargement) : optimisation, calibration, XML WIDesigner, air et souffle.

## Choix
- Enregistrer et ouvrir un projet sont dans l'en-tête : ils agissent sur toute la page, se trouvent sans défiler, à côté de « Reprendre ».
- `ProjectFiles.svelte` (hors liste de la tâche) reçoit une propriété `part` (`project` ou `xml`) : une instance par emplacement, chacune avec ses messages.
- Ouvrir un projet recrée le bloc XML (`openCount`) : ses messages et la confirmation d'alésage en attente sont effacés, comme avant.
- Le repli ne démonte rien : les Web Workers continuent, résultats et messages restent.
- Signes sur « Avancé » fermé (CSS `:has`) : calcul en cours, erreur, confirmation attendue, résultat disponible, message de fichier.
- Impression : les titres d'étapes, les nouveaux blocs et « Avancé » sont masqués. Les anciens titres restent imprimés.

## Vérifications
- `npm run check` et `npm test` verts. Test ajouté : `tests/ui/appSteps.test.ts`.
- Chromium sans interface : PDF avant et après (FR, EN, page et gabarit) identiques, texte et pixels à 50 dpi.
- Au navigateur : repli pendant une optimisation (le calcul se termine), import XML invalide, ouverture d'un projet, largeur 390 px sans débordement, thème sombre.
- Non vérifié au navigateur : signe « confirmation attendue » (alésage conique), calibration repliée.

## À réviser
- Les erreurs de cotes s'affichent à l'étape 2, pas à l'étape 1 où l'on saisit (position inchangée).
- Sur téléphone, le bloc projet prend trois lignes avant l'étape 1.
