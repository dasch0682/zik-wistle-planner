# Phase 6, tâche 6 : relecture finale avant publication

Date : 14/12/2026. Relecteur (opus), rapport recopié par la session principale (l'agent n'a pas d'outil d'écriture). Diff relu : `git diff df649fc..HEAD` (tâches 2 à 5). Java : `reference/WWIDesigner`, commit 786ca5b.
Lancé : `npm run check` 0 erreur ; `npm test` 683 réussis, 1 ignoré ; build dans le scratchpad : `LICENSE`, `NOTICE`, `licenses/` copiés, identiques aux sources.

## Bilan
Pas de bloquant pour la fusion. Un bloquant pour la publication. 2 écarts à corriger (corrigés). 9 remarques.

## Bloquant (publication, tâche 8)
B1. Le code source n'est pas indiqué à côté de l'application publiée (GPL 3, § 6 d : le bundle minifié est du code objet). `NOTICE` ne donne que l'URL de WIDesigner ; `src/ui/App.svelte` n'a pas de pied de page. Proposition : pied de page FR/EN « GPL 3 ou ultérieure, sans garantie », lien vers le dépôt et vers `LICENSE` ; URL du dépôt dans `NOTICE`. L'URL contient l'identifiant GitHub du propriétaire : accord de l'utilisateur requis.

## À corriger (faits par la session principale le 14/12/2026)
1. `NOTICE` : « some legacy files under version 2 or later » sans source. Sondé : les 104 notices GPL de `reference/WWIDesigner/WWIDesigner/src` disent « either version 3 ». Parenthèse supprimée ; « is intended to be » remplacé par « is ».
2. `README.md` : « Chromium seulement » remplacé par « Chromium ; Firefox en partie (rendu et calcul) », FR et EN.

## Remarques
- R1. Contrôles du moteur (`study.ts`, `optimize.ts`, `calibrate.ts`) propres au projet ; Java ramène le niveau de souffle dans 0 à 10 (`LinearVInstrumentTuner.java` l. 103-110) au lieu de lever une erreur. Plage 0 à 10 sourcée (`OptimizationPreferences.java` l. 124). `RunError extends RangeError` : classement des workers inchangé.
- R2. `i18n.ts` l. 843-845 : pour une `DesignError`, messages répétés sans numéro de trou. Chemin presque jamais atteint (bouton désactivé). Dédoublonner.
- R3. Seuil `UNCHANGED = 1e-9` mm (`OptimizePanel.svelte`) cohérent ; `apply` sans test automatique.
- R4. `App.svelte` l. 93-95 : `fitBounds()` inutile après les bornes par défaut ; choisir un plan remet le profil `lowWhistle` (voulu, documenté).
- R5. R10 de la phase 5 : les trois chemins qui changent le nombre de trous appellent `fitBounds`. Pas de cas oublié.
- R6. `vite.config.ts` : `cpSync` relatif au répertoire courant ; `path.resolve(config.root, …)` serait plus robuste.
- R7. Mentions d'auteur : chaque fichier porté a source, commit, GPL (ou Apache 2.0) et « Modified ». 29 fichiers sans ligne Copyright : leur Java n'en a pas (vérifié un par un). Fichiers écrits ici : « Written for zik-wistle-planner ». `study.ts` l. 5 ne cite que Burton Patkau ; le copyright couvre les trois auteurs.
- R8. Incertitude de `docs/licences.md` levée : bundle = svelte 5.61.0, clsx 2.1.1, esm-env 1.2.2 (MIT).
- R9. Données personnelles : aucune dans les fichiers suivis, le bundle ou les commits (seule adresse : l'auteur de clsx, imposée par la licence MIT). Gonzato : cotes et pages reprises avec attribution, aucune image, textes rédigés en propre (comparaison mot à mot impossible, guide absent).

## R5, R6, R8 de la phase 5
- R5 (`&` nu, CR LF, `XmlParser.ts`) : pas avant publication. Tolérance en lecture, sans perte.
- R6 (trous non triés à l'import, `whistleXml.ts` l. 165-189) : après publication. Java trie (`Instrument.java` l. 406-407) ; trier à l'import serait fidèle.
- R8 (origine « calcul » du périmètre, `templateLayout.ts`) : pas avant publication ; diamètre extérieur affiché avec « H ».

## Non vérifié
Comparaison mot à mot avec le guide de Gonzato. Tâche 1 (E8) relue à part.
