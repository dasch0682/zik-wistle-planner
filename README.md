# zik-wistle-planner

## Français

### But
Application web statique (TypeScript, Svelte) pour concevoir et fabriquer des whistles. Elle prédit l'accord, place les trous et produit des schémas cotés. Premier usage : low whistles en PVC en RÉ et en DO.

Le moteur de calcul est une réécriture de la partie whistle de WIDesigner. Il est séparé de l'interface et testable seul.

### État
Phases 0 à 5 faites. Phase 6 en cours. Le détail est dans `docs/passation.md` et `docs/plan.md`.

### Fonctions
- Saisie des cotes, des doigtés et des notes cibles (plans RÉ et DO).
- Accord prédit.
- Optimisation des trous.
- Calibration à partir de mesures.
- Planches cotées et gabarit 1:1.
- Enregistrement et ouverture en JSON. Import et export XML WIDesigner.
- Interface en français et en anglais.

### Lancer et vérifier
Node 26 (avec nvm : `nvm use`). Puis :

```
npm ci
npm run dev
```

Vérifier :

```
npm run check
npm test
npm run build
```

Le build copie `LICENSE`, `NOTICE` et `licenses/` dans `dist/`.

### Limites
- Des valeurs sont provisoires et certaines cotes ne sont pas modélisées. Voir `docs/passation.md` et `docs/questions.md`.
- Perce cylindrique seulement.
- Navigateurs vérifiés : Chromium ; Firefox en partie (rendu et calcul). Voir `docs/taches/phase6-verifications.md`.

### Crédits
- [WIDesigner](https://github.com/edwardkort/WWIDesigner), d'Edward Kort et des auteurs. Le commit de référence est noté dans `docs/analyse-java.md`.
- Apache Commons Math (code réécrit pour l'optimisation).

### Licence
GPL 3 ou ultérieure. Voir `LICENSE`, `NOTICE` et `docs/licences.md`.

## English

### Purpose
Static web app (TypeScript, Svelte) to design and build whistles: predicted tuning, hole placement, dimensioned drawings. First use: PVC low whistles in D and C. The calculation engine is a rewrite of the whistle part of WIDesigner, separate from the UI.

### Status
Phases 0 to 5 done. Phase 6 in progress. See `docs/passation.md` and `docs/plan.md` (in French).

### Features
Input, predicted tuning, hole optimization, calibration from measurements, dimensioned drawings and 1:1 template, JSON save/open, WIDesigner XML import/export. French and English UI.

### Run and check
Node 26 (nvm), then `npm ci` and `npm run dev`. Check with `npm run check`, `npm test`, `npm run build`.

### Limits
Some values are provisional and some dimensions are not modeled (see `docs/passation.md`, `docs/questions.md`). Cylindrical bore only. Verified in Chromium; partly in Firefox (rendering and calculation).

### Credits and license
Based on [WIDesigner](https://github.com/edwardkort/WWIDesigner) by Edward Kort and contributors (commit in `docs/analyse-java.md`), and on Apache Commons Math. GPL 3 or later: see `LICENSE`, `NOTICE`, `docs/licences.md`.
