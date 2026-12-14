# Phase 7 : lisibilité de l'interface et des impressions

Date : 14/12/2026. Branche : `ux-lisibilite` (part de `main`, 5172dd9). Origine : retour « la page est confuse » et analyse de la session principale (résumé ci-dessous). Une tâche = un livrable, un critère, des fichiers. Niveaux et modèles : `CLAUDE.md`, section Orchestration.

Principe : retirer d'abord, modifier ensuite, ajouter en dernier. Le moteur (`src/engine/`) ne change pas.

## Règles d'orchestration propres à cette phase
- `src/ui/i18n.ts` est touché par presque toutes les tâches : deux agents ne tournent en parallèle que si l'un des deux ne touche pas `i18n.ts` ni `App.svelte`.
- L'agent n'a pas le navigateur : il rend `npm run check` et `npm test` verts, et écrit son détail dans `docs/taches/phase7-uN.md`. La session principale vérifie au navigateur (serveur `dev`, port 5173), par lecture de page d'abord, capture réduite seulement pour un changement visuel.
- Impression : la session principale produit un PDF avec le Chromium sans interface de Playwright (`~/.cache/ms-playwright/chromium_headless_shell-*`, option `--print-to-pdf`) et le relit. Le papier réel reste à l'utilisateur.
- Chaque tâche validée : commit sur `ux-lisibilite`, ligne d'état ici, `docs/passation.md` à jour. Rien n'est poussé sans accord.

## Décisions de l'utilisateur
D1 à D5 validées le 14/12/2026, telles que proposées ci-dessous. D3 : principe validé, seuil non fixé ; U10 livre le tableau sans repère, le repère attend une valeur sourcée ou donnée par l'utilisateur.

- D1 (U7) : parcours en trois étapes « Plan et tube », « Accord (facultatif) », « Fabriquer et imprimer », avec une section « Avancé » repliée (optimisation, calibration, XML, air et souffle).
- D2 (U8) : le plan fixe la tonalité ; la liste des 20 tonalités passe en avancé.
- D3 (U10) : seuil d'écart (en cents) au-delà duquel une note est signalée. Aucune valeur n'est proposée sans source.
- D4 (U11) : planches gardées. Proposition : « découpes et perçage par étape » enrichie d'un tableau des cotes, plus le gabarit. Retirer ou replier « vue d'ensemble », « bec en coupe », « fenêtre et canal d'air », « corps et trous ».
- D5 (U4) : marques d'origine. Proposition : ne marquer que H (hypothèse) et M (calibration) ; retirer P, S, C des champs et des planches.

## Éléments ajoutés par l'utilisateur
- 14/12/2026, objectif de la page (dit par l'utilisateur) :
  1. modéliser des whistles ;
  2. éventuellement, charger des modèles déjà testés et validés ;
  3. par une boucle de retour entre instruments réels et modèle théorique, améliorer le modèle et offrir davantage de modèles validés expérimentalement.

  L'interface ne doit pas laisser entendre que charger un plan est le seul objectif. Traitement : D6, puis U16.

- D6 (validée le 14/12/2026, remplace en partie D1 et D2) : avant publication, la conception est le parcours principal. Sous-titre centré sur la conception ; choix de la tonalité et du tube en première étape ; plans existants présentés comme point de départ facultatif, sans les dire « validés » ; optimisation des trous dans le parcours principal. La calibration reste en avancé. La boucle d'amélioration du modèle et le critère d'un modèle « validé » sont pour une phase ultérieure.

## Tâches

| # | Tâche | Niveau | Agent (modèle) | Fichiers | Critère | État |
|---|---|---|---|---|---|---|
| U1 | Une seule note par sujet : « Schéma, pas un gabarit 1:1 » (5×), « Interprétation… » (3×), « Hauteur de fenêtre … non dessiné » (3×), « Arrêter interrompt… » (2×), légende sous chaque planche | moyen | schemas (sonnet) | `src/ui/App.svelte`, `src/ui/plate/*.svelte`, `OptimizePanel.svelte`, `CalibratePanel.svelte`, `i18n.ts` | Chaque phrase n'apparaît qu'une fois dans le texte de la page (FR et EN) | fait |
| U2 | Couleur d'alerte réservée aux points qui exigent une action (Ø ext. à mesurer, erreurs) ; air, ordre des trous, hauteur de fenêtre en texte neutre | faible | schemas (sonnet, effort bas) | `App.svelte`, `AirSettings.svelte`, `plate/StepsPlate.svelte` | Liste des éléments `.warning` restants, chacun justifié | fait |
| U3 | Jargon retiré ou déplacé : « décision E1 », fippleFactor et alésage conique, mentions WIDesigner dans le corps (gardées au pied de page), « Beta (sans unité) » expliqué en une ligne | faible | porteur (sonnet, effort bas) | `i18n.ts`, `ProjectFiles.svelte`, `TuningTable.svelte` | Aucun identifiant interne visible ; crédits WIDesigner toujours présents (licence) | fait |
| U4 | Marques d'origine selon D5 | moyen | schemas (sonnet) | `DimField.svelte`, `plate/*Layout.ts`, `plate/*.svelte`, `i18n.ts` | Champs et planches conformes à D5 ; tests des layouts à jour | fait (marque M à l’écran non vue au navigateur) |
| U5 | Notation des notes cohérente avec la langue (pas « D », « C-nat » sous un en-tête « RÉ ») | moyen | schemas (sonnet) | `TuningTable.svelte`, `i18n.ts` | Une seule notation par langue dans l'en-tête, le tableau et l'export (l'XML garde les noms WIDesigner) | fait |
| U6 | Libellés : « Revenir au plan » → « Réinitialiser les cotes » ; un seul bouton « Imprimer le gabarit » ; « Imprimer » renommé selon U12 | faible | porteur (sonnet, effort bas) | `App.svelte`, `i18n.ts` | Aucun bouton en double | fait |
| U7 | Parcours en étapes et section « Avancé » repliée (D1) | moyen | schemas (sonnet) | `App.svelte`, `i18n.ts` | Au chargement : seules les étapes 1 à 3 visibles, avancé replié ; rien de perdu fonctionnellement | fait |
| U8 | Plan et tonalité (D2) ; le plan entre dans le projet JSON (limite notée en passation) | moyen | porteur (sonnet) | `App.svelte`, `src/engine/design/project.ts`, `tests/` | Aller-retour JSON ; ancien format lu | fait |
| U9 | Bloc « Mesurez votre tube » (Ø int., Ø ext.) en tête ; fenêtre et bec repliés ; trous en tableau (n°, position, Ø) | moyen | schemas (sonnet) | `App.svelte`, `DimField.svelte`, nouveau `HoleTable.svelte`, `i18n.ts` | 6 lignes de trous au lieu de 12 ; saisie et sauvegarde automatique inchangées | fait |
| U10 | Tableau d'accord : Note, Doigté, Écart par défaut ; cible, poids, suppression en avancé ; doigtés visiblement cliquables ; repère d'écart selon D3 | moyen | schemas (sonnet) | `TuningTable.svelte`, `i18n.ts` | Optimisation inchangée (mêmes poids) ; repère conforme à D3 | fait (sans repère d’écart) |
| U11 | Planches selon D4 | moyen | schemas (sonnet) | `App.svelte`, `plate/*` | Plus aucune cote de trou ou de fenêtre dessinée deux fois à l'écran | fait |
| U12 | Impression « fiche atelier » : tableau des cotes, étapes, alerte Ø ext. ; ni champs, ni tableau d'accord, ni panneaux | moyen | schemas (sonnet) | `App.svelte` (CSS print), nouveau composant éventuel | PDF de 1 à 2 pages relu par la session principale | fait (PDF relu ; papier réel non vérifié) |
| U13 | Gabarit : en-tête complet en page 1 seulement, pages suivantes « 100 % · règle 100 mm · page n/3 » ; repère de raccord unique ; une vignette à l'écran | moyen | schemas (sonnet) | `plate/TemplatePlate.svelte`, `plate/templateLayout.ts`, tests | Échelle 1:1 inchangée (règle de 100 mm mesurée dans le PDF) ; tests du layout verts | fait (PDF Chromium relu ; papier réel non vérifié) |
| U16 | Parcours centré sur la conception (D6) | moyen | schemas (sonnet) | `App.svelte`, `i18n.ts`, `OptimizePanel.svelte`, tests | Tonalité et optimisation visibles sans ouvrir « Avancé » ; un plan reste facultatif ; aucune saisie perdue en silence | fait (tonalité éloignée : voir « À réviser ») |
| U14 | Relecture finale : licence, mentions d'auteur, FR et EN complets, rien de perdu | élevé | relecteur (opus) | — | Aucun écart bloquant | fait (`phase7-relecture.md`, `phase7-corrections.md`) |
| U15 | Pousser, PR vers `main` (publication à la fusion) | faible | session principale | — | CI verte ; accord de l'utilisateur | accord requis |

Ordre prévu : U3 et U13 en parallèle (fichiers distincts), puis U1, U2, U6, U5 ; puis, décisions prises, U4, U7, U9, U8, U10, U11, U12 ; U14, U15.

## À réviser
- Non vérifié par l'analyse : affichage mobile, rendu de l'optimisation terminée.
- U13 : le chiffre de graduation 420 est rogné en bas de la page 2 du gabarit (antérieur à U13).
- U13 : la ligne des pages 2 et 3 réutilise « vérifier : 100 mm » au lieu de « règle 100 mm ».
- U1 : pour U12, les titres « fenêtre » et « étapes » s'impriment sur une page sans leur dessin ; la page des étapes dessinées n'a pas la mention 1:1.
- U5 : pour U10, à 420 px les colonnes poids et suppression du tableau d'accord sont hors écran (défilement horizontal).
- U5 : un nom de note saisi ou composé (« low D », « RÉ ») n'est pas converti.
- U7 : sur téléphone, le bloc projet prend trois lignes avant l'étape 1.
- U9 : `src/ui/dimIssues.ts` recopie des conditions de `validateDesign` ; à vérifier en U14 (risque de divergence).
- U8 : changer de tonalité ou de tempérament remplace encore l'accord sans confirmation ; les fmin/fmax mesurés sont reportés par rang d'un plan à l'autre (à décider).
- U10 : un poids modifié (0 = note ignorée) ne se voit pas quand le tableau est replié.
- U11 : en U12, retirer le `screen-only` du tableau des cotes et corriger l'ordre de tabulation des planches (ordre CSS différent du source).
- U12 : les mentions `print-only` des planches repliées ne servent plus. Si un navigateur n'envoie pas `afterprint`, Ctrl+P resterait sur le gabarit après une impression du gabarit.
- U14, C4 : les planches repliées et le tableau d'accord ne s'impriment plus ; à faire valider par l'utilisateur.
- U14, restent : M2, M3, M6 à M10 ; l'import XML d'un accord et « Ouvrir un projet » remplacent sans confirmation.
- U16 : choisir une tonalité éloignée ne donne pas de point de départ à la bonne échelle ; l'optimisation depuis le plan RÉ laisse des écarts inutilisables (SOL3 : -122 à +387 cents ; RÉ5 : -158 à +211, `phase7-u16.md`). Fait le 14/12/2026 : départ mis à l'échelle (`point-de-depart.md`).
- U16 : la liste française des tonalités montre deux « SOL », distingués par les Hz seulement.
