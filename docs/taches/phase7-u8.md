# U8 : le plan fixe la tonalité et entre dans le projet (D2)

Date : 14/12/2026.

## Ce qui change
- Choisir un plan charge ses cotes, sa tonalité (RÉ ou DO) et l'accord généré (tempérament gardé).
- La liste des 20 tonalités est dans « Avancé ». La note de l'étape 2 le dit.
- Projet JSON version 4 : champ `plan` (`"D"`, `"C"` ou `null`). Sauvegarde automatique comprise.
- `src/ui/plans.ts` (nouveau, hors liste) : plans, accord généré, détection des saisies.

## Changement de plan avec des saisies
- Une confirmation s'affiche sous le sélecteur : « Charger le plan » ou « Annuler ». Rien ne change avant.
- Elle apparaît si l'accord diffère de l'accord généré (nom, cible, doigté, poids, nombre de notes), ou si les cotes ne sont celles d'aucun plan.
- « Réinitialiser les cotes » : confirmation seulement si l'accord est modifié (les cotes, c'est la demande).
- Confirmé : cotes, tonalité et accord sont remplacés ; les bornes d'optimisation reviennent au profil `lowWhistle`.
- fmin/fmax mesurés : reportés par rang si le nombre de notes est le même, sinon effacés avec un message (inchangé).
- Sans saisie : chargement direct. Une tonalité choisie dans « Avancé » revient à celle du plan.

## Plan inconnu (`null`)
- Projet version 1 à 3 (ouvert ou repris) : sélecteur « Aucun plan », « Réinitialiser les cotes » désactivé, une phrase l'explique. Cotes, tonalité et accord du fichier sont gardés. Le plan n'est pas deviné.
- XML instrument importé : même état.
- XML accord importé : plan et tonalité inchangés.
- Choisir un plan sort de cet état, avec la même confirmation.

## Vérifications
- `npm run check` et `npm test`. Tests : `project.test.ts` (versions 1, 2, 3, plan), `plans.test.ts`, `appSteps.test.ts`.
- Non vérifié : navigateur (confirmation, annulation du sélecteur, reprise).

## À réviser
- Changer la tonalité ou le tempérament remplace encore l'accord sans confirmation (annoncé par la note, inchangé).
- fmin/fmax mesurés sur un instrument sont reportés sur l'accord d'un autre plan (inchangé).
- Après import d'un XML accord, la phrase « Accord visé : gamme diatonique sur… » cite toujours la tonalité courante (inchangé).
