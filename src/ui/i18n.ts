// Home-made dictionary, French and English.
// SPDX-License-Identifier: GPL-3.0-or-later

import type { IssueCode } from '../engine/design/design.ts';
import type { Caveat, DimensionKey, Origin } from '../engine/design/whistle.ts';

export type Lang = 'fr' | 'en';

export interface Messages {
  locale: string;
  title: string;
  subtitle: string;
  reset: string;
  print: string;
  dimensions: string;
  holes: string;
  hole: string;
  position: string;
  diameter: string;
  labels: Record<DimensionKey, string>;
  origin: Record<Origin, string>;
  originMark: Record<Origin, string>;
  originLegend: string;
  caveats: Record<Caveat, string>;
  provisionalWarning: string;
  outerMismatch: string;
  tuning: string;
  tuningSource: string;
  airNote: (temperature: string, pressure: string, humidity: string, co2: string, level: string) => string;
  note: string;
  fingering: string;
  fingeringHelp: string;
  target: string;
  predicted: string;
  cents: string;
  noRange: string;
  noRangeCount: (n: number) => string;
  issues: Record<IssueCode, string>;
  calculationFailed: string;
  plateTitle: string;
  plateNote: string;
  blade: string;
  windowWidthShort: string;
  windowLengthShort: string;
  boreShort: string;
  outerShort: string;
  plugToFoot: string;
  plugAt: string;
  overviewTitle: string;
  overviewNote: string;
  beakNotModelled: string;
  windwayShort: string;
  bladeToFoot: string;
  footLabel: string;
  mouthTitle: string;
  mouthNote: string;
  windowTitle: string;
  windowNote: string;
  topView: string;
  crossSection: string;
  plugFace: string;
  plugRecessShort: string;
  windwayHeightShort: string;
  bladeAngleNotModelled: string;
  windwayWidthNotModelled: string;
  windowHeightNote: (value: string) => string;
  stepsTitle: string;
  stepsNote: string;
  stepCut: string;
  stepWindow: string;
  stepPlug: string;
  stepHoles: string;
  stepBeakNotModelled: string;
  plugBodyNotModelled: string;
  stepsHoleOrder: string;
  printTemplate: string;
  templateTitle: string;
  templateNote: string;
  templateAssembly: (count: number, overlap: string) => string;
  templateInstruction: string;
  templatePage: (n: number, count: number) => string;
  templateCheck: string;
  templateWrap: (outer: string, perimeter: string) => string;
  templateOuterAssumed: string;
  templateNoFit: string;
  templateSeam: string;
  templateAxis: string;
  templateWindow: string;
  templateJoinNext: (page: number) => string;
  templateJoinPrevious: (page: number) => string;
  templateFromBlade: string;
}

const fr: Messages = {
  locale: 'fr-FR',
  title: 'Planificateur de whistle',
  subtitle: 'Low whistle en RÉ, plan publié par Guido Gonzato (« The Low-Tech Whistle », p. 14)',
  reset: 'Revenir au plan',
  print: 'Imprimer',
  dimensions: 'Cotes (mm)',
  holes: 'Trous, mesurés depuis le biseau',
  hole: 'Trou',
  position: 'Position',
  diameter: 'Diamètre',
  labels: {
    innerDiameter: 'Diamètre intérieur',
    length: 'Longueur biseau-pied',
    wallThickness: 'Épaisseur de paroi',
    outerDiameter: 'Diamètre extérieur',
    windowLength: 'Longueur de fenêtre',
    windowWidth: 'Largeur de fenêtre',
    windowHeight: 'Hauteur de fenêtre',
    windwayHeight: "Hauteur du canal d'air",
    windwayLength: "Longueur du canal d'air",
    plugRecess: 'Retrait du bouchon derrière la fenêtre',
    beta: 'Beta (sans unité)',
  },
  origin: { plan: 'plan publié', hypothese: 'hypothèse', saisie: 'saisie', calcul: 'calcul' },
  originMark: { plan: 'P', hypothese: 'H', saisie: 'S', calcul: 'C' },
  originLegend: 'P plan publié · H hypothèse · S saisie · C calcul',
  caveats: {
    windowLengthReading: 'Interprétation : « 8 x 12 à 14 » lu comme longueur 8.',
    windowWidthReading: 'Interprétation : « 12 à 14 » lu comme largeur, borne basse.',
  },
  provisionalWarning: 'Les hypothèses sont provisoires : ni mesurées ni sourcées. L’accord prédit en dépend.',
  outerMismatch: 'Diamètre extérieur différent de diamètre intérieur + 2 × paroi.',
  tuning: 'Accord prédit',
  tuningSource: 'Cible : RÉ grave (D4) juste, données de WIDesigner (D4-Just.xml, GPL 3 ou ultérieure).',
  airNote: (t, p, h, c, level) =>
    `Choix provisoire : air soufflé à ${t} °C, ${p} kPa, humidité ${h} %, CO2 ${c}. Niveau de souffle ${level}.`,
  note: 'Note',
  fingering: 'Doigté',
  fingeringHelp: '● fermé, ○ ouvert, du biseau vers le pied.',
  target: 'Cible (Hz)',
  predicted: 'Prédite (Hz)',
  cents: 'Cents',
  noRange: 'sans plage de jeu',
  noRangeCount: (n) => `Notes sans plage de jeu : ${n}.`,
  issues: {
    notPositive: 'Une cote est vide, nulle ou négative.',
    boreOrder: 'La longueur et le bouchon ne forment pas un tube valide.',
    holeOrder: 'Les trous doivent être dans l’ordre depuis le biseau.',
    holeOutside: 'Un trou est hors du tube.',
    fingeringLength: 'Les doigtés ne correspondent pas au nombre de trous.',
  },
  calculationFailed: 'Le calcul a échoué pour ces cotes.',
  plateTitle: 'Planche : corps et trous',
  plateNote: 'Tube vu de dessus. Cotes en mm. Schéma, pas un gabarit 1:1.',
  blade: 'biseau',
  windowWidthShort: 'larg.',
  windowLengthShort: 'long.',
  boreShort: 'int.',
  outerShort: 'ext.',
  plugToFoot: 'Total bouchon-pied',
  plugAt: 'Bouchon à',
  overviewTitle: "Planche : vue d'ensemble",
  overviewNote: 'Whistle entier, bec en haut. Cotes principales en mm. Schéma, pas un gabarit 1:1.',
  beakNotModelled: 'bec : non modélisé',
  windwayShort: "canal d'air",
  bladeToFoot: 'Biseau-pied',
  footLabel: 'pied',
  mouthTitle: 'Planche : bec en coupe',
  mouthNote:
    "Coupe longitudinale, amont à gauche, origine 0 au biseau. Le bec (bouchon compris) n'est pas modélisé ; la position verticale du canal dans le tube n'est pas dans le modèle. Schéma, pas un gabarit 1:1.",
  windowTitle: "Planche : fenêtre et canal d'air",
  windowNote: "Fenêtre vue de dessus, canal d'air en coupe transversale. Cotes en mm. Schéma, pas un gabarit 1:1.",
  topView: 'Vue de dessus',
  crossSection: "Coupe transversale du canal d'air",
  plugFace: 'face du bouchon',
  plugRecessShort: 'retrait',
  windwayHeightShort: 'haut.',
  bladeAngleNotModelled: 'angle du biseau : non modélisé',
  windwayWidthNotModelled: 'largeur : non modélisée',
  windowHeightNote: (v) => `Hauteur de fenêtre ${v} : paramètre de calcul, non dessiné.`,
  stepsTitle: 'Planche : découpes et perçage par étape',
  stepsNote:
    "Quatre étapes dans l'ordre de fabrication. Toutes les cotes sont mesurées depuis le biseau (0), en mm. Les étapes 2 et 3 sont agrandies. Schéma, pas un gabarit 1:1.",
  stepCut: 'Couper le tube à longueur',
  stepWindow: 'Découper la fenêtre',
  stepPlug: 'Placer le bouchon',
  stepHoles: 'Percer les trous',
  stepBeakNotModelled: 'extrémité amont du tube et bec : non modélisés',
  plugBodyNotModelled: 'longueur du bouchon : non modélisée',
  stepsHoleOrder:
    "Trous dans l'ordre du tube, du biseau vers le pied : c'est l'ordre des cotes mesurées depuis le biseau. Le modèle ne fixe pas d'ordre de perçage.",
  printTemplate: 'Imprimer le gabarit',
  templateTitle: 'Gabarit 1:1 pour impression A4',
  templateNote:
    "Aperçu réduit à l'écran. À l'impression, chaque page est à l'échelle réelle : 1 mm sur le papier est 1 mm sur le tube. Rien n'est réduit.",
  templateAssembly: (count, overlap) =>
    `${count} pages A4 à raccorder sur les repères. Chevauchement ${overlap} mm (zone grisée), même portion du tube sur les deux pages.`,
  templateInstruction:
    'Imprimer à 100 % (échelle réelle), sans « ajuster à la page ». Vérifier la règle de 100 mm avant de découper.',
  templatePage: (n, count) => `Page ${n} sur ${count}`,
  templateCheck: 'vérifier : 100 mm',
  templateWrap: (outer, perimeter) => `Largeur de bande = π × Ø ext. ${outer} = ${perimeter}`,
  templateOuterAssumed:
    "Le Ø extérieur est une hypothèse, pas une mesure : mesurer le tube et le saisir avant de percer. L'épaisseur du papier n'est pas prise en compte.",
  templateNoFit: 'La bande est trop large pour une page A4 : gabarit inutilisable pour ce diamètre.',
  templateSeam: 'jonction du papier',
  templateAxis: 'axe des trous',
  templateWindow: 'fenêtre',
  templateJoinNext: (page) => `raccord page ${page}`,
  templateJoinPrevious: (page) => `raccord page ${page}`,
  templateFromBlade: 'cotes depuis le biseau (0), en mm',
};

const en: Messages = {
  locale: 'en-GB',
  title: 'Whistle planner',
  subtitle: 'Low D whistle, plan published by Guido Gonzato (“The Low-Tech Whistle”, p. 14)',
  reset: 'Back to the plan',
  print: 'Print',
  dimensions: 'Dimensions (mm)',
  holes: 'Holes, measured from the blade',
  hole: 'Hole',
  position: 'Position',
  diameter: 'Diameter',
  labels: {
    innerDiameter: 'Inner diameter',
    length: 'Blade-to-foot length',
    wallThickness: 'Wall thickness',
    outerDiameter: 'Outer diameter',
    windowLength: 'Window length',
    windowWidth: 'Window width',
    windowHeight: 'Window height',
    windwayHeight: 'Windway height',
    windwayLength: 'Windway length',
    plugRecess: 'Plug set back behind the window',
    beta: 'Beta (no unit)',
  },
  origin: { plan: 'published plan', hypothese: 'assumption', saisie: 'input', calcul: 'computed' },
  originMark: { plan: 'P', hypothese: 'A', saisie: 'I', calcul: 'C' },
  originLegend: 'P published plan · A assumption · I input · C computed',
  caveats: {
    windowLengthReading: 'Interpretation: “8 x 12 to 14” read as length 8.',
    windowWidthReading: 'Interpretation: “12 to 14” read as width, lower bound.',
  },
  provisionalWarning: 'Assumptions are provisional: neither measured nor sourced. The predicted tuning depends on them.',
  outerMismatch: 'Outer diameter differs from inner diameter + 2 × wall.',
  tuning: 'Predicted tuning',
  tuningSource: 'Target: low D (D4) just intonation, WIDesigner data (D4-Just.xml, GPL 3 or later).',
  airNote: (t, p, h, c, level) =>
    `Provisional choice: blown air at ${t} °C, ${p} kPa, humidity ${h} %, CO2 ${c}. Blowing level ${level}.`,
  note: 'Note',
  fingering: 'Fingering',
  fingeringHelp: '● closed, ○ open, from blade to foot.',
  target: 'Target (Hz)',
  predicted: 'Predicted (Hz)',
  cents: 'Cents',
  noRange: 'no playing range',
  noRangeCount: (n) => `Notes without a playing range: ${n}.`,
  issues: {
    notPositive: 'A dimension is empty, zero or negative.',
    boreOrder: 'Length and plug do not make a valid tube.',
    holeOrder: 'Holes must be in order from the blade.',
    holeOutside: 'A hole is outside the tube.',
    fingeringLength: 'Fingerings do not match the number of holes.',
  },
  calculationFailed: 'The calculation failed for these dimensions.',
  plateTitle: 'Plate: body and holes',
  plateNote: 'Tube seen from above. Dimensions in mm. A diagram, not a 1:1 template.',
  blade: 'blade',
  windowWidthShort: 'width',
  windowLengthShort: 'length',
  boreShort: 'bore',
  outerShort: 'outer',
  plugToFoot: 'Plug-to-foot total',
  plugAt: 'Plug at',
  overviewTitle: 'Plate: overview',
  overviewNote: 'Whole whistle, beak at the top. Main dimensions in mm. A diagram, not a 1:1 template.',
  beakNotModelled: 'beak: not modelled',
  windwayShort: 'windway',
  bladeToFoot: 'Blade to foot',
  footLabel: 'foot',
  mouthTitle: 'Plate: beak in section',
  mouthNote:
    'Longitudinal section, upstream on the left, origin 0 at the blade. The beak (plug included) is not modelled; the vertical position of the windway in the tube is not in the model. A diagram, not a 1:1 template.',
  windowTitle: 'Plate: window and windway',
  windowNote: 'Window seen from above, windway in cross-section. Dimensions in mm. A diagram, not a 1:1 template.',
  topView: 'Top view',
  crossSection: 'Windway cross-section',
  plugFace: 'plug face',
  plugRecessShort: 'set-back',
  windwayHeightShort: 'height',
  bladeAngleNotModelled: 'blade angle: not modelled',
  windwayWidthNotModelled: 'width: not modelled',
  windowHeightNote: (v) => `Window height ${v}: a calculation parameter, not drawn.`,
  stepsTitle: 'Plate: cuts and drilling by step',
  stepsNote:
    'Four steps in making order. All dimensions are measured from the blade (0), in mm. Steps 2 and 3 are enlarged. A diagram, not a 1:1 template.',
  stepCut: 'Cut the tube to length',
  stepWindow: 'Cut the window',
  stepPlug: 'Place the plug',
  stepHoles: 'Drill the holes',
  stepBeakNotModelled: 'upstream end of the tube and beak: not modelled',
  plugBodyNotModelled: 'plug length: not modelled',
  stepsHoleOrder:
    'Holes in tube order, from the blade to the foot: the order of the dimensions measured from the blade. The model does not set a drilling order.',
  printTemplate: 'Print the template',
  templateTitle: '1:1 template for A4 printing',
  templateNote:
    'Reduced preview on screen. When printed, every page is at true scale: 1 mm on paper is 1 mm on the tube. Nothing is reduced.',
  templateAssembly: (count, overlap) =>
    `${count} A4 pages to join on the marks. ${overlap} mm overlap (shaded zone), same part of the tube on both pages.`,
  templateInstruction: 'Print at 100 % (actual size), not "fit to page". Check the 100 mm ruler before cutting.',
  templatePage: (n, count) => `Page ${n} of ${count}`,
  templateCheck: 'check: 100 mm',
  templateWrap: (outer, perimeter) => `Band width = π × outer Ø ${outer} = ${perimeter}`,
  templateOuterAssumed:
    'The outer diameter is an assumption, not a measurement: measure the tube and enter it before drilling. Paper thickness is not accounted for.',
  templateNoFit: 'The band is too wide for an A4 page: the template is unusable for this diameter.',
  templateSeam: 'paper seam',
  templateAxis: 'hole axis',
  templateWindow: 'window',
  templateJoinNext: (page) => `join page ${page}`,
  templateJoinPrevious: (page) => `join page ${page}`,
  templateFromBlade: 'dimensions from the blade (0), in mm',
};

export const MESSAGES: Record<Lang, Messages> = { fr, en };

export function formatNumber(value: number, locale: string, decimals?: number): string {
  return new Intl.NumberFormat(
    locale,
    decimals === undefined
      ? { maximumFractionDigits: 3, useGrouping: false }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false },
  ).format(value);
}
