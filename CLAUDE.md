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
Suivre `docs/plan.md`.
Ressources externes (outils, cotes testées) : `docs/ressources.md`. La session principale coordonne : elle confie la lecture du Java aux agents et vérifie leurs affirmations dans le code, par sondage.
Lire le Java et l'exécuter sont deux choses distinctes. Tout ce qui est porté ou affirmé doit venir d'une lecture du code. L'exécution commence en phase 2.
Une question ne remonte à l'utilisateur que si la lecture du code ne suffit pas à la trancher.
Une tâche = une classe ou une planche, un critère de réussite, une liste de fichiers.
Deux agents en parallèle au plus, sur des fichiers distincts. Pas d'équipe d'agents.
Si le porteur échoue deux fois sur une tâche, la confier à un agent en opus.
Le dépôt est public : ne committer aucune donnée personnelle. Demander avant de publier l'application.

## Orchestration
- Chaque tâche d'un plan de phase porte un niveau de complexité, qui fixe le modèle de l'agent :
  - faible : haiku ou sonnet, effort bas (texte, configuration, tests à lancer) ;
  - moyen : sonnet, effort moyen (composant, portage simple) ;
  - élevé : opus, effort élevé (solveur, formule, relecture, tâche échouée deux fois).
- Une phase découpée, la session principale enchaîne les tâches sans rendre la main. Elle ne s'arrête que pour : un arrêt de validation de `docs/plan.md`, une action qui exige l'accord de l'utilisateur (push, publication, réponse à une question), ou un contexte trop grand (alors passation et prompt de reprise).
- Les points non bloquants vont dans la section « À réviser » du plan de phase. On les règle en cours de route quand c'est possible.
- Quand l'utilisateur doit intervenir : notification sur son téléphone (remote control actif), puis on continue les tâches qui n'en dépendent pas.

## Contexte et sessions
La mémoire du projet est dans les fichiers, pas dans la conversation. `docs/passation.md` donne l'état courant : phase, décisions récentes, prochaine tâche, fichiers à lire. Il est mis à jour à chaque tâche validée.
Changer de session à chaque arrêt pour validation, et dès qu'une session a couvert une phase entière ou une longue digression. La session principale le signale d'elle-même, avec le prompt de reprise (court, renvoyant à `docs/passation.md`), le modèle et l'effort conseillés.
Session principale : Opus, effort moyen. Effort élevé seulement pour une analyse ou une relecture difficile.
Sous-agents : modèle et effort de `.claude/agents/`. Reprendre le même agent seulement si la tâche suivante prolonge la précédente sur les mêmes fichiers. Sinon, nouvel agent avec un brief court qui renvoie aux fichiers au lieu de recopier le contexte. Chaque agent écrit le détail dans un fichier et rend un résumé court.
