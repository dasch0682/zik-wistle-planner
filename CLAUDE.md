# zik-wistle-planner

Réécriture en TypeScript + Svelte de la partie whistle de WIDesigner, en application web statique, avec des schémas cotés. Premier usage : low whistles en PVC en RÉ et en DO.

## Réponses
En français. La réponse d'abord. Phrases courtes. Pas d'emojis. Une seule question à la fois, seulement si nécessaire.
N'invente aucune cote, aucun chiffre, aucune source. Signale en une ligne ce qui est incertain.

## Source de vérité
Le code Java de https://github.com/edwardkort/WWIDesigner, cloné dans `reference/WWIDesigner` (ignoré par git). Noter le commit utilisé dans `docs/analyse-java.md`.
Ne pas se fier à la mémoire ni à de vieux articles.

## Licence
GPL 3 ou ultérieure. Garder les mentions d'auteur dans chaque fichier porté, indiquer la modification et la date. Vérifier la licence de chaque dépendance et de chaque exemple repris.
Ne copier ni texte ni figure du guide de Gonzato (CC BY-NC-ND).

## Code
- TypeScript strict. Code et commentaires en anglais. Interface en français et en anglais.
- Moteur de calcul séparé de l'interface, testable seul.
- Toute formule portée a un test comparé à la sortie Java (`fixtures/`).
- Cotes en mm. Trous mesurés depuis le biseau.

## Méthode
Suivre `docs/plan.md`. La session principale coordonne et ne lit pas le Java elle-même.
Une tâche = une classe ou une planche, un critère de réussite, une liste de fichiers.
Deux agents en parallèle au plus, sur des fichiers distincts. Pas d'équipe d'agents.
Si le porteur échoue deux fois sur une tâche, la confier à un agent en opus.
Le dépôt est public : ne committer aucune donnée personnelle. Demander avant de publier l'application.
