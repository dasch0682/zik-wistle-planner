# Après publication : découpage

Date : 14/12/2026. Source : `docs/taches/phase6-plan.md` (« Après publication »), `docs/questions.md` E6 et E7.

| # | Tâche | Niveau | Agent | Fichiers | Critère | État |
|---|---|---|---|---|---|---|
| A | R6 phase 5 : trier les trous à l'import XML (Java : `Instrument.java`, `makePositionList(hole)`). R6 phase 6 : chemins de `vite.config.ts` résolus depuis `config.root` | faible | porteur (sonnet) | `src/engine/design/whistleXml.ts`, son test, `vite.config.ts` | Un XML aux trous désordonnés donne les mêmes cotes qu'en ordre ; build lancé depuis un autre dossier copie les licences | faite |
| B | E6 : origine `calibration` (marque M), distincte à l'écran et sur les planches ; projet JSON v3, lecture v1 et v2 gardée | moyen | schemas (sonnet) | `whistle.ts`, `project.ts`, `CalibratePanel.svelte`, `DimField.svelte`, `i18n.ts`, `plate/`, tests du projet | Appliquer une calibration marque M ; aller-retour v3 ; v1 et v2 lus | faite |
| C | E7 : sauvegarde automatique (localStorage) et bouton « Reprendre le dernier projet » ; le projet gardé n'est pas écrasé au démarrage | moyen | schemas (sonnet), après B | `src/ui/autosave.ts`, `App.svelte`, `ProjectFiles.svelte`, `i18n.ts`, tests | Modifier, recharger, reprendre : même état ; recharger sans modifier garde le projet | faite |
