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
