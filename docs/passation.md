# Passation

État au 13/12/2026. À lire en premier dans une nouvelle session, avec `CLAUDE.md`.

## Où en est le projet
- Phases 0, 1 et 2 faites (`docs/plan.md`). Phase 1 validée par l'utilisateur.
- Branche de travail : `phase-2-reference` (part de `phase-1-analyse`). Rien n'est poussé ni fusionné dans `main`.
- Java de référence : `reference/WWIDesigner`, commit 786ca5b (clone superficiel, ignoré par git). JDK 8 installé (OpenJDK 1.8.0_514).
- Aucun code TypeScript pour l'instant.

## Décisions prises
- Modèle physique nécessaire : on porte WIDesigner. Le guide de Gonzato ne contient pas de modèle ; ses plans RÉ et DO low servent de contrôle (`docs/plan.md`, cas d'essai).
- B1 : données de référence produites par un programme Java autonome (`tools/java-fixtures`, `scripts/make-fixtures.sh`).
- C3 : les exemples XML de WIDesigner sont copiés dans `fixtures/inputs/`, Feadog compris, avec leur source.
- C1 : Commons Math est sous Apache 2.0 (vérifié dans le jar). Reste à lire l'annexe « derivative works » avant de porter BOBYQA ou Brent.

## Fichiers à lire selon la tâche
- Formules et unités : `docs/modele.md`. Carte du code et ordre de portage : `docs/analyse-java.md` §10.
- Données de référence : `docs/fixtures.md`, `fixtures/java/index.json`.
- Questions ouvertes : `docs/questions.md`. Ressources externes : `docs/ressources.md`.

## Prochaine étape : phase 3, tranche verticale
Une flûte, l'accord prédit, une planche. **Arrêt pour validation à la fin.**
1. Créer le projet TypeScript + Svelte (moteur séparé de l'interface, tests, intégration continue). Vérifier la licence de chaque dépendance.
2. Porter la chaîne minimale de l'accord prédit, une classe par tâche, dans l'ordre de `docs/analyse-java.md` §10, chaque classe testée contre `fixtures/java/`.
3. Contrôler l'accord prédit sur les plans RÉ et DO de Gonzato.
4. Une première planche cotée (agent `schemas`).

## Décisions à demander à l'utilisateur pendant la phase 3
- A1 : reproduire ou corriger le décalage d'index (une fixture du cas fautif existe : `fixtures/java/optimization/index-shift.json`).
- A2 : air par défaut (souffle 27 °C ou ambiant 20 °C ; écart mesuré : 11,4 cents).
- A6 : exposer le niveau de souffle.
- Gonzato : ses plans ne donnent pas toutes les grandeurs du modèle (hauteur du canal d'air, beta, etc.). Ne pas les inventer : demander comment les fixer (calibration, valeurs d'un exemple, mesure).
