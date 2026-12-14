# Phase 6, tâche 5 : vérifications

Date : 14/12/2026. Session principale. Build de production servi par `vite preview` (configuration `preview-dist` de `.claude/launch.json`, port 4173).

## Fait
- Chromium (navigateur intégré), build de production : page chargée, aucune erreur console.
- Firefox 162, en headless (`firefox --headless --screenshot`, 1280 x 2400) : page rendue en entier, planche « vue d'ensemble » dessinée. L'accord prédit est calculé. Les valeurs relevées sont identiques à celles de Chromium : RÉ 292,3 Hz (-8 cents), MI 331,2 (+4), FA# 369,4 (+11), dernière note 1133,2 (-62).
- Tâche 2, dans Chromium : un champ de borne vidé reprend sa dernière valeur (R11). Avec 6 trous, le nombre de bornes suit le mode : 12 (taille), 14 (position), 26 (les deux). Changer le plan ne crée pas de boucle d'effets (R10). Aucune erreur console.
- Arrêt en cours de calibration (mode combiné, Chromium). Pendant le calcul, « Arrêter » est actif. Après l'arrêt, le panneau affiche « Calcul arrêté : aucun résultat, cotes inchangées. » Une relance aboutit ensuite. Les mesures du test sont fictives (cibles ±3 %) : les valeurs calibrées obtenues n'ont aucun sens physique.

## Non fait
- Firefox : aucune interaction testée (capture statique seulement). Impression non testée.
- Safari : indisponible sous Linux.
- Impression du gabarit sur papier réel : l'utilisateur doit la faire. Critère : la règle de 100 mm mesure 100 mm.
- Sélecteur de fichier réel (ouvrir un JSON ou un XML depuis le disque) : l'utilisateur doit le faire, ou un outil qui pilote une vraie boîte de dialogue.
