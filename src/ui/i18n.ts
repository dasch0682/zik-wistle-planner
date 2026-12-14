// Home-made dictionary, French and English.
// SPDX-License-Identifier: GPL-3.0-or-later

import type { PlanId, ProjectErrorCode } from '../engine/design/project.ts';
import type { LostCode, WhistleXmlErrorCode } from '../engine/design/whistleXml.ts';
import type { RunErrorCode } from '../engine/design/study.ts';
import type { IssueCode } from '../engine/design/design.ts';
import type { Temperament } from '../engine/design/targetTuning.ts';
import type { Caveat, DimensionKey, Origin } from '../engine/design/whistle.ts';

const SOLFEGE: Record<string, string> = { C: 'DO', D: 'RÉ', E: 'MI', F: 'FA', G: 'SOL', A: 'LA', B: 'SI' };

const ACCIDENTALS: Record<string, string> = { '': '', '#': '♯', '##': '♯♯', b: '♭', bb: '♭♭', '-nat': '♮' };

/** A whole WIDesigner note name: letter, accidental, optional octave ("C-nat", "Bb", "F#5"). */
const NOTE_NAME = /^([A-G])(##|bb|#|b|-nat)?(\d?)$/;

/**
 * Note name as shown in a language; the data keep the WIDesigner name. Anything else
 * ("high D", "E5 open", a name typed by the user) is shown as it is.
 */
function displayNote(name: string, lang: Lang): string {
  const match = NOTE_NAME.exec(name);
  if (match === null) return name;
  const [, letter, accidental, octave] = match;
  return `${lang === 'fr' ? SOLFEGE[letter!] : letter}${ACCIDENTALS[accidental ?? '']}${octave}`;
}

export type Lang = 'fr' | 'en';

export interface Messages {
  locale: string;
  title: string;
  subtitle: string;
  footerLicence: string;
  footerSource: string;
  footerLicenceText: string;
  reset: string;
  print: string;
  /** Title and origin of the dimensions on the printed workshop sheet. */
  sheetTitle: string;
  sheetSource: (plan: string | null, edited: boolean) => string;
  dimensions: string;
  holes: string;
  hole: string;
  /** Header of the hole number column. */
  holeNumber: string;
  measureTitle: string;
  /** Title of the folded window and beak dimensions, and what the fold signals. */
  mouthDimensions: string;
  foldError: string;
  foldAssumed: (n: number) => string;
  foldReadings: (n: number) => string;
  position: string;
  diameter: string;
  labels: Record<DimensionKey, string>;
  /** Only the origins flagged on screen and on paper have a name and a mark. */
  origin: Partial<Record<Origin, string>> & Record<'hypothese' | 'calibration', string>;
  originMark: Partial<Record<Origin, string>> & Record<'hypothese' | 'calibration', string>;
  caveats: Record<Caveat, string>;
  provisionalWarning: string;
  outerMismatch: string;
  tuning: string;
  planLabel: string;
  plans: Record<PlanId, string>;
  planNone: string;
  planNoneNote: string;
  /** Confirmation before a change erases input: its title, its accept button and its question. */
  changeTitle: Record<'plan' | 'key' | 'temperament', string>;
  changeAccept: Record<'plan' | 'key' | 'temperament', string>;
  changeAction: Record<'plan' | 'key' | 'temperament', (target: string) => string>;
  /** `key` is the chosen key a plan would replace, or null. */
  changeConfirm: (action: string, dimensions: boolean, tuning: boolean, measures: boolean, key: string | null) => string;
  /** A label followed by its text, with the colon of the language. */
  captioned: (label: string, text: string) => string;
  planCancel: string;
  keyLabel: string;
  /** Display form of a WIDesigner note name; unrecognized names are returned unchanged. */
  noteName: (name: string) => string;
  /** Key from its scientific label ("D4", "Bb3") and its frequency. */
  keyName: (label: string, frequency: string) => string;
  temperamentLabel: string;
  temperaments: Record<Temperament, string>;
  tuningSource: (key: string, temperament: string) => string;
  keyChangeNote: string;
  /** A key sets the target only: said next to the key, with a link to the optimization. */
  keyNote: string;
  keyOptimizeLink: string;
  /** The dimensions are still those of a plan made for another key. */
  keyOffPlan: (plan: string, planKey: string) => string;
  /** Scaled starting dimensions for a key other than the plan's (not a WIDesigner rule). */
  scaleButton: (plan: string) => string;
  scaleHelp: (ratio: string) => string;
  scaleDone: string;
  scaleTitle: string;
  scaleConfirm: string;
  scaleAccept: string;
  planHelp: string;
  airNote: (temperature: string, pressure: string, humidity: string, co2: string, level: string) => string;
  holeToggle: (note: number, hole: number, open: boolean) => string;
  targetHelp: string;
  addNote: string;
  /** Button unfolding the targets, weights, adding and removing of notes. */
  tuningMore: string;
  /** Sense of the sign of the deviation column. */
  centsHelp: string;
  removeNote: string;
  advancedTitle: string;
  stepPlanTitle: string;
  stepTuningTitle: string;
  stepMakeTitle: string;
  advancedSection: string;
  advancedContents: string;
  /** Signs shown on the closed "advanced" section. */
  signRunning: string;
  signError: string;
  signConfirm: string;
  signResult: string;
  signFile: string;
  airHelp: string;
  airBlown: string;
  airAmbient: string;
  temperature: string;
  pressure: string;
  humidity: string;
  co2: string;
  blowingLevel: string;
  blowingHelp: string;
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
  /** Shown once on screen, and on each printed plate. */
  diagramNote: string;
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
  tableTitle: string;
  tableMark: string;
  tableFromBlade: string;
  tableOther: string;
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
  /** Always true, whatever the origin of the outer diameter. */
  templatePaperNote: string;
  templateNoFit: string;
  templateSeam: string;
  templateAxis: string;
  templateWindow: string;
  templateJoinNext: (page: number) => string;
  templateJoinPrevious: (page: number) => string;
  templateFromBlade: string;
  weight: string;
  weightHelp: string;
  optimizeTitle: string;
  optimizeIntro: string;
  optimizeMode: string;
  optimizeModes: Record<'size' | 'position' | 'both', string>;
  boundsTitle: string;
  boundsHelp: string;
  boundsHelpJava: string;
  boundsDefault: string;
  boundsBad: string;
  boundMin: string;
  boundMax: string;
  boundLength: string;
  boundGap: (hole: number, last: boolean) => string;
  boundDiameter: (hole: number) => string;
  optimizeRun: string;
  optimizeStop: string;
  optimizeRunning: (done: string, max: string) => string;
  optimizeStopped: string;
  optimizeStopNote: string;
  optimizeInvalid: string;
  optimizeFailed: string;
  engineBlowingLevel: string;
  engineBounds: string;
  engineMeasures: string;
  engineUnexpected: string;
  optimizeNotConverged: string;
  optimizeClamp: string;
  resultTitle: string;
  normBefore: string;
  normAfter: string;
  normHelp: string;
  evaluationsLabel: string;
  centsBefore: string;
  centsAfter: string;
  predictedAfter: string;
  optimizeApply: string;
  optimizeUndo: string;
  optimizeApplied: string;
  optimizeStale: string;
  optimizeRounding: string;
  boundTouched: (label: string, side: 'min' | 'max', value: string, bound: string) => string;
  boundTouchedNote: string;
  calibrateTitle: string;
  calibrateIntro: string;
  calibrateMode: string;
  calibrateModes: Record<'window' | 'beta' | 'both', string>;
  calibrateModeUses: Record<'window' | 'beta' | 'both', string>;
  calibrateBounds: (window: string, beta: string) => string;
  measuresTitle: string;
  measuresHelp: string;
  measuredMin: string;
  measuredMax: string;
  measuredNone: string;
  measuredPositive: string;
  weightInteger: string;
  exportFailed: string;
  calibrateFailed: string;
  calibrateNotConverged: string;
  calibrateParams: string;
  paramBefore: string;
  paramAfter: string;
  paramWindowHeight: string;
  paramBeta: string;
  fminBefore: string;
  fminAfter: string;
  fmaxBefore: string;
  fmaxAfter: string;
  calibrateApply: string;
  calibrateApplied: string;
  calibrateUndo: string;
  calibrateStale: string;
  calibrateRounding: string;
  calibrateOrigin: string;
  filesTitle: string;
  filesIntro: string;
  projectName: string;
  projectSave: string;
  projectOpen: string;
  projectSaved: (file: string) => string;
  projectOpened: (file: string) => string;
  projectBoundsIgnored: string;
  resume: string;
  resumeNote: string;
  xmlTitle: string;
  xmlIntro: string;
  xmlExportInstrument: string;
  xmlExportTuning: string;
  xmlImportInstrument: string;
  xmlImportTuning: string;
  xmlExported: (file: string) => string;
  xmlImportedInstrument: (file: string) => string;
  xmlImportedTuning: (file: string, notes: string) => string;
  /** Shown when new target notes replace measured limits and the note count differs. */
  measuresDropped: string;
  xmlTuningHoles: (tuningHoles: string, holes: string) => string;
  xmlReplaces: string;
  lostTitle: string;
  lostItems: Record<LostCode, string>;
  taperTitle: string;
  taperText: string;
  taperConfirm: string;
  taperCancel: string;
  projectErrors: Record<ProjectErrorCode, string>;
  xmlErrors: Record<WhistleXmlErrorCode, string>;
  fileReadFailed: string;
  fileUnknownError: string;
  errorAt: (path: string) => string;
}

const fr: Messages = {
  locale: 'fr-FR',
  title: 'Planificateur de whistle',
  subtitle: 'Concevoir un whistle à six trous : tonalité, tube, trous, puis cotes et gabarit à imprimer.',
  footerLicence: 'Logiciel libre sous licence GNU GPL version 3 ou ultérieure, sans aucune garantie. Calcul, rapports et doigtés portés de WIDesigner.',
  footerSource: 'Code source',
  footerLicenceText: 'Texte de la licence',
  reset: 'Réinitialiser les cotes',
  print: 'Imprimer la fiche atelier',
  sheetTitle: 'Fiche atelier',
  sheetSource: (plan, edited) =>
    plan === null
      ? 'Cotes sans plan publié de départ.'
      : edited
        ? `Plan de départ : ${plan}. Cotes modifiées depuis.`
        : `Plan : ${plan}.`,
  dimensions: 'Cotes (mm)',
  holes: 'Trous, mesurés depuis le biseau',
  hole: 'Trou',
  holeNumber: 'N°',
  measureTitle: 'Mesurez votre tube',
  mouthDimensions: 'Fenêtre et bec',
  foldError: 'erreur à corriger',
  foldAssumed: (n) => `${n} hypothèse${n > 1 ? 's' : ''}`,
  foldReadings: (n) => `${n} interprétation${n > 1 ? 's' : ''}`,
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
  origin: { hypothese: 'hypothèse', calibration: 'calibration' },
  originMark: { hypothese: 'H', calibration: 'M' },
  caveats: {
    windowLengthReading: 'Interprétation : « 8 x 12 à 14 » lu comme longueur 8.',
    windowWidthReading: 'Interprétation : « 12 à 14 » lu comme largeur, borne basse.',
  },
  provisionalWarning: 'Les hypothèses sont provisoires : ni mesurées ni sourcées. L’accord prédit en dépend.',
  outerMismatch: 'Diamètre extérieur différent de diamètre intérieur + 2 × paroi.',
  tuning: 'Accord visé et accord prédit',
  planLabel: 'Plan de départ (facultatif)',
  plans: { D: 'RÉ grave (Gonzato, p. 14)', C: 'DO grave (Gonzato, p. 15)' },
  planNone: 'Aucun plan',
  planNoneNote: 'Aucun plan n’est associé à ces cotes. En choisir un remplace les cotes et l’accord visé.',
  changeTitle: { plan: 'Charger le plan', key: 'Changer de tonalité', temperament: 'Changer de tempérament' },
  changeAccept: { plan: 'Charger le plan', key: 'Changer de tonalité', temperament: 'Changer de tempérament' },
  changeAction: {
    plan: (name) => `Charger « ${name} »`,
    key: (name) => `Passer à la tonalité ${name}`,
    temperament: (name) => `Passer au tempérament ${name}`,
  },
  changeConfirm: (action, dimensions, tuning, measures, key) => {
    const replaced = [dimensions && 'les cotes modifiées', key && `la tonalité choisie (${key})`, tuning && 'l’accord visé modifié'].filter(Boolean).join(' et ');
    const effects = [replaced && `remplace ${replaced}`, measures && 'efface des fréquences mesurées']
      .filter(Boolean)
      .join(', et ');
    return `${action} ${effects}. Pour tout garder, annulez puis enregistrez le projet.`;
  },
  captioned: (label, text) => `${label} : ${text}`,
  planCancel: 'Annuler',
  keyLabel: 'Tonalité (note la plus grave)',
  noteName: (name) => displayNote(name, 'fr'),
  // No octave number in the French key list: French octave numbering differs.
  keyName: (label, f) => `${displayNote(label.replace(/\d+$/, ''), 'fr')} · ${f} Hz`,
  temperamentLabel: 'Tempérament',
  temperaments: { just: 'juste', equal: 'égal' },
  tuningSource: (key, temp) =>
    `Accord visé : gamme diatonique sur ${key}, tempérament ${temp}, doigtés de whistle à 6 trous, diapason LA 440 Hz.`,
  keyNote: 'La tonalité fixe l’accord visé. Elle ne recalcule pas les cotes : ni les trous ni la longueur ne changent.',
  keyOptimizeLink: 'Adapter les cotes : optimisation des trous (étape 2)',
  keyOffPlan: (plan, planKey) => `Les cotes sont encore celles du plan ${plan}, prévu pour ${planKey}.`,
  scaleButton: (plan) => `Partir du plan ${plan} mis à l’échelle`,
  scaleHelp: (ratio) =>
    `Point de départ pour l’optimisation : longueur et positions des trous du plan × ${ratio} (rapport des fréquences). Tube, diamètres et fenêtre inchangés. Règle propre à cette page, absente de WIDesigner.`,
  scaleDone: 'Cotes mises à l’échelle. Ce ne sont pas des cotes finies : lancez l’optimisation.',
  scaleTitle: 'Remplacer la longueur et les positions',
  scaleConfirm: 'La longueur et les positions des trous affichées seront remplacées.',
  scaleAccept: 'Remplacer',
  planHelp: 'Plans publiés par Guido Gonzato (« The Low-Tech Whistle »), en RÉ et en DO graves. En charger un remplace les cotes, la tonalité et l’accord visé.',
  keyChangeNote: 'Changer la tonalité ou le tempérament remplace l’accord visé ; une confirmation est demandée si des modifications ou des mesures seraient perdues.',
  airNote: (t, p, h, c, level) =>
    `Air : ${t} °C, ${p} kPa, humidité ${h} %, CO2 ${c} ppm. Niveau de souffle ${level}. Réglables dans les réglages avancés.`,
  holeToggle: (note, hole, open) => `Note ${note}, trou ${hole} : ${open ? 'ouvert' : 'fermé'}`,
  tuningMore: 'Cibles, poids, ajout et suppression (avancé)',
  centsHelp: 'Écart : note prédite par rapport à la cible ; positif = plus haute.',
  targetHelp: 'Cible vide : note sans fréquence visée, sans écart calculé.',
  addNote: 'Ajouter une note',
  removeNote: 'Supprimer la note',
  advancedTitle: 'Air et souffle',
  stepPlanTitle: 'Tonalité et tube',
  stepTuningTitle: 'Accord et trous',
  stepMakeTitle: 'Fabriquer et imprimer',
  advancedSection: 'Avancé',
  advancedContents: 'Calibration, XML, air et souffle',
  signRunning: 'calcul en cours',
  signError: 'erreur',
  signConfirm: 'confirmation attendue',
  signResult: 'résultat disponible',
  signFile: 'message de fichier',
  airHelp:
    'L’air dans le tube fixe la vitesse du son, donc toutes les notes. Défaut : air soufflé. Sur un tube PVC d’exemple, l’air ambiant baisse l’accord prédit d’environ 11 cents.',
  airBlown: 'Air soufflé (défaut)',
  airAmbient: 'Air ambiant',
  temperature: 'Température (°C)',
  pressure: 'Pression (kPa)',
  humidity: 'Humidité relative (%)',
  co2: 'CO2 (ppm)',
  blowingLevel: 'Niveau de souffle (0 à 10)',
  blowingHelp:
    'Le niveau de souffle (0 à 10) place chaque note dans sa plage jouable. Défaut : 5.',
  note: 'Note',
  fingering: 'Doigté',
  fingeringHelp: '● fermé, ○ ouvert, du biseau vers le pied. Cliquer un trou pour l’ouvrir ou le fermer.',
  target: 'Cible (Hz)',
  predicted: 'Prédite (Hz)',
  cents: 'Écart (cents)',
  noRange: 'sans plage de jeu',
  noRangeCount: (n) => `Notes sans plage de jeu : ${n}.`,
  issues: {
    notPositive: 'Une cote est vide, nulle ou négative.',
    boreOrder: 'La longueur et le bouchon ne forment pas un tube valide.',
    holeOrder: 'Les trous doivent être dans l’ordre depuis le biseau.',
    holeOutside: 'Un trou est hors du tube.',
    fingeringLength: 'Les doigtés ne correspondent pas au nombre de trous.',
    targetFrequency: 'Une fréquence visée est nulle ou négative.',
    air: 'Un paramètre de l’air est hors limites (pression positive, humidité de 0 à 100 %).',
  },
  calculationFailed: 'Le calcul a échoué pour ces cotes.',
  plateTitle: 'Planche : corps et trous',
  diagramNote: 'Cotes en mm. Schéma, pas un gabarit 1:1.',
  plateNote: 'Tube vu de dessus.',
  blade: 'biseau',
  windowWidthShort: 'larg.',
  windowLengthShort: 'long.',
  boreShort: 'int.',
  outerShort: 'ext.',
  plugToFoot: 'Total bouchon-pied',
  plugAt: 'Bouchon à',
  overviewTitle: "Planche : vue d'ensemble",
  overviewNote: 'Whistle entier, bec en haut. Cotes principales.',
  beakNotModelled: 'bec : non modélisé',
  windwayShort: "canal d'air",
  bladeToFoot: 'Biseau-pied',
  footLabel: 'pied',
  mouthTitle: 'Planche : bec en coupe',
  mouthNote:
    "Coupe longitudinale, amont à gauche, origine 0 au biseau. Le bec (bouchon compris) n'est pas modélisé ; la position verticale du canal dans le tube n'est pas dans le modèle.",
  windowTitle: "Planche : fenêtre et canal d'air",
  windowNote: "Fenêtre vue de dessus, canal d'air en coupe transversale.",
  topView: 'Vue de dessus',
  crossSection: "Coupe transversale du canal d'air",
  plugFace: 'face du bouchon',
  plugRecessShort: 'retrait',
  windwayHeightShort: 'haut.',
  bladeAngleNotModelled: 'angle du biseau : non modélisé',
  windwayWidthNotModelled: 'largeur : non modélisée',
  windowHeightNote: (v) => `Hauteur de fenêtre ${v} : paramètre de calcul, non dessiné.`,
  stepsTitle: 'Planche : découpes et perçage par étape',
  tableTitle: 'Tableau des cotes (mm)',
  tableMark: 'Repère',
  tableFromBlade: 'Depuis le biseau',
  tableOther: 'Tube, fenêtre et bec',
  stepsNote:
    "Quatre étapes dans l'ordre de fabrication. Toutes les cotes sont mesurées depuis le biseau (0). Les étapes 2 et 3 sont agrandies.",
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
    "Le Ø extérieur est une hypothèse, pas une mesure : mesurer le tube et le saisir avant de percer.",
  templatePaperNote: "L'épaisseur du papier n'est pas prise en compte.",
  templateNoFit: 'La bande est trop large pour une page A4 : gabarit inutilisable pour ce diamètre.',
  templateSeam: 'jonction du papier',
  templateAxis: 'axe des trous',
  templateWindow: 'fenêtre',
  templateJoinNext: (page) => `raccord page ${page}`,
  templateJoinPrevious: (page) => `raccord page ${page}`,
  templateFromBlade: 'cotes depuis le biseau (0), en mm',
  weight: 'Poids',
  weightHelp: 'Poids : importance de la note dans l’optimisation. Vide = 1, 0 ou négatif = note ignorée.',
  optimizeTitle: 'Optimisation des trous',
  optimizeIntro:
    'Cherche les cotes des trous qui rapprochent l’accord prédit de l’accord visé (bornes en mm). Il part des cotes affichées : si elles sont loin de la tonalité choisie, le résultat peut être mauvais. Vérifiez les écarts et la longueur avant d’appliquer.',
  optimizeMode: 'Que faire varier',
  optimizeModes: {
    size: 'Taille des trous (longueur inchangée)',
    position: 'Position des trous et longueur',
    both: 'Taille, position des trous et longueur',
  },
  boundsTitle: 'Bornes (mm)',
  boundsHelp: 'Bornes pré-remplies : profil « low whistle ». Modifiables.',
  boundsHelpJava: 'Bornes pré-remplies : profil enregistré dans le projet ouvert, plus étroit que « low whistle ». Modifiables.',
  boundsDefault: 'Bornes par défaut',
  boundsBad: 'Chaque borne basse doit être inférieure à la borne haute.',
  boundMin: 'Min',
  boundMax: 'Max',
  boundLength: 'Longueur biseau-pied',
  boundGap: (hole, last) => (last ? `Trou ${hole} → pied` : `Trou ${hole} → trou ${hole + 1}`),
  boundDiameter: (hole) => `Diamètre du trou ${hole}`,
  optimizeRun: 'Lancer',
  optimizeStop: 'Arrêter',
  optimizeRunning: (done, max) => `Évaluations : ${done} (limite ${max})`,
  optimizeStopped: 'Calcul arrêté : aucun résultat, cotes inchangées.',
  optimizeStopNote: 'Arrêter interrompt le calcul et perd tout résultat partiel.',
  optimizeInvalid: 'Corrigez d’abord les cotes ou l’accord : le calcul est impossible.',
  optimizeFailed: 'L’optimisation a échoué.',
  engineBlowingLevel: 'Le niveau de souffle doit être un entier de 0 à 10.',
  engineBounds: 'Les bornes ne conviennent pas : bon nombre de valeurs, minimum inférieur au maximum.',
  engineMeasures: 'Le nombre de mesures ne correspond pas au nombre de notes.',
  engineUnexpected: 'Erreur inattendue du calcul (message d’origine, en anglais) :',
  optimizeNotConverged: 'L’optimiseur n’a pas abouti : cotes inchangées.',
  optimizeClamp: 'Une cote hors des bornes est ramenée dans les bornes avant le calcul : l’écart « avant » est celui de ce point.',
  resultTitle: 'Résultat',
  normBefore: 'Écart avant',
  normAfter: 'Écart après',
  normHelp: 'Somme pondérée des carrés des écarts, en cents².',
  evaluationsLabel: 'Évaluations',
  centsBefore: 'Avant (cents)',
  centsAfter: 'Après (cents)',
  predictedAfter: 'Prédite après (Hz)',
  optimizeApply: 'Appliquer',
  optimizeUndo: 'Revenir aux cotes d’avant',
  optimizeApplied: 'Cotes appliquées.',
  optimizeStale: 'Les cotes ou l’accord ont changé depuis ce calcul : relancez-le.',
  optimizeRounding: 'Les cotes appliquées sont arrondies à 0,01 mm.',
  boundTouched: (label, side, value, bound) =>
    `${label} : ${value} mm, à la borne ${side === 'max' ? 'haute' : 'basse'} (${bound} mm).`,
  boundTouchedNote:
    'Une valeur à la borne (à 0,01 mm près) peut venir d’un modèle ou de bornes à revoir.',
  calibrateTitle: 'Calibration depuis des mesures',
  calibrateIntro:
    'Ajuste la hauteur de fenêtre et/ou beta pour que les limites de jeu prédites approchent celles que vous avez mesurées sur le sifflet réel. Beta est un coefficient sans unité du gain de l’embouchure : il agit sur la fréquence minimale jouable prédite et, par elle, sur l’accord prédit.',
  calibrateMode: 'Que calibrer',
  calibrateModes: { window: 'Hauteur de fenêtre', beta: 'Beta', both: 'Les deux (combiné)' },
  calibrateModeUses: {
    window: 'Utilise la fréquence maximale mesurée de chaque note.',
    beta: 'Utilise la fréquence minimale mesurée de chaque note.',
    both: 'Utilise les fréquences minimale et maximale mesurées.',
  },
  calibrateBounds: (window, beta) => `Bornes du moteur : hauteur de fenêtre ${window} mm, beta ${beta}.`,
  measuresTitle: 'Fréquences mesurées',
  measuresHelp:
    'En Hz, par note. Champ vide : en mode « hauteur de fenêtre » ou « beta », la note est ignorée ; en mode combiné, une note sans aucune mesure est comparée à sa fréquence cible. Les colonnes inutilisées par le choix ci-dessus sont grisées. Les mesures sont enregistrées dans le projet ; un accord XML importé avec fmin et fmax les remplit.',
  measuredMin: 'Min. mesurée (Hz)',
  measuredMax: 'Max. mesurée (Hz)',
  measuredPositive: 'Une fréquence mesurée doit être strictement positive (en Hz).',
  weightInteger: 'Le poids doit être un entier : la valeur saisie a été arrondie.',
  exportFailed: 'L’export ou l’enregistrement a échoué : les données ne peuvent pas être écrites.',
  measuredNone: 'Saisissez au moins une fréquence mesurée utile au choix ci-dessus.',
  calibrateFailed: 'La calibration a échoué.',
  calibrateNotConverged: 'Le calibrateur n’a pas abouti : valeurs inchangées.',
  calibrateParams: 'Valeurs calibrées',
  paramBefore: 'Avant',
  paramAfter: 'Après',
  paramWindowHeight: 'Hauteur de fenêtre (mm)',
  paramBeta: 'Beta (sans unité)',
  fminBefore: 'Min. avant (Hz)',
  fminAfter: 'Min. après (Hz)',
  fmaxBefore: 'Max. avant (Hz)',
  fmaxAfter: 'Max. après (Hz)',
  calibrateApply: 'Appliquer',
  calibrateApplied: 'Valeurs appliquées (origine « calibration »).',
  calibrateUndo: 'Revenir aux valeurs d’avant',
  calibrateStale: 'Les cotes, l’accord, l’air ou les mesures ont changé depuis ce calcul : relancez-le.',
  calibrateRounding: 'Appliqué : hauteur de fenêtre arrondie à 0,01 mm, beta à 0,001.',
  calibrateOrigin:
    'Les valeurs calibrées sont marquées « M » (calibration) : elles sont calculées depuis vos fréquences mesurées.',
  filesTitle: 'Fichiers',
  filesIntro:
    'Le projet JSON garde tout : cotes et origines, plan, tonalité, tempérament, accord et poids, air, souffle, mode et bornes d’optimisation. Le XML est celui de WIDesigner.',
  projectName: 'Nom du projet',
  projectSave: 'Enregistrer le projet (JSON)',
  projectOpen: 'Ouvrir un projet (JSON)',
  projectSaved: (file) => `Projet enregistré : ${file}.`,
  projectOpened: (file) => `Projet ouvert : ${file}.`,
  projectBoundsIgnored: 'Les bornes du fichier ne correspondent pas au mode ou au nombre de trous : bornes par défaut remises.',
  resume: 'Reprendre le dernier projet',
  resumeNote: 'La sauvegarde automatique reste dans ce navigateur.',
  xmlTitle: 'XML WIDesigner',
  xmlIntro:
    'L’export écrit deux fichiers (instrument et accord).',
  xmlExportInstrument: 'Exporter l’instrument (XML)',
  xmlExportTuning: 'Exporter l’accord (XML)',
  xmlImportInstrument: 'Importer un instrument (XML)',
  xmlImportTuning: 'Importer un accord (XML)',
  xmlExported: (file) => `Fichier écrit : ${file}.`,
  xmlImportedInstrument: (file) => `Instrument importé : ${file}.`,
  xmlImportedTuning: (file, notes) => `Accord importé : ${file} (${notes} notes).`,
  measuresDropped: 'Les notes visées ont changé : des fréquences mesurées de la calibration ont été effacées.',
  xmlTuningHoles: (a, b) =>
    `L’accord importé a ${a} trous, l’instrument en a ${b} : le calcul signale l’écart tant qu’ils diffèrent.`,
  xmlReplaces: 'L’import remplace les cotes ou l’accord en cours.',
  lostTitle: 'Champs du fichier que le modèle ne garde pas (perdus à l’import) :',
  lostItems: {
    fippleFactor: 'facteur du biseau',
    holeName: 'nom des trous',
    holeInnerCurvatureRadius: 'rayon de courbure intérieur des trous',
    borePointName: 'nom des points d’alésage',
    intermediateBorePoints: 'points d’alésage intermédiaires',
    boreTaper: 'conicité de l’alésage (le diamètre du pied est gardé partout)',
    openEnd: 'indication d’extrémité ouverte des doigtés',
  },
  taperTitle: 'Alésage non cylindrique',
  taperText:
    'Ce fichier a un alésage dont le diamètre change (tête conique). Le modèle n’a qu’un diamètre. Simplifier garde le diamètre du pied pour tout l’alésage : le calcul acoustique CHANGE, les notes prédites ne seront pas celles de l’instrument décrit par le fichier.',
  taperConfirm: 'Simplifier et importer',
  taperCancel: 'Annuler',
  projectErrors: {
    notJson: 'Ce fichier n’est pas du JSON.',
    notProject: 'Ce fichier n’est pas un projet de ce planificateur.',
    versionMissing: 'Le fichier n’indique pas sa version.',
    versionUnsupported: 'Version de projet non prise en charge',
    fieldMissing: 'Champ manquant',
    fieldType: 'Type de champ incorrect',
    fieldValue: 'Valeur non permise',
  },
  xmlErrors: {
    xml: 'Ce fichier n’est pas un XML WIDesigner valide',
    noMouthpiece: 'L’instrument n’a pas d’embouchure (mouthpiece).',
    missingField: 'Élément manquant dans l’instrument',
    mouthpiecePosition: 'L’embouchure doit être à la position 0.',
    noHoles: 'L’instrument n’a aucun trou : l’épaisseur de paroi vient de la hauteur des trous.',
    holeHeights: 'Les trous ont des hauteurs différentes : le modèle n’a qu’une épaisseur de paroi.',
    boreStart: 'Le premier point d’alésage est dans la fenêtre.',
    boreNotCylindrical: 'L’alésage n’est pas cylindrique.',
    noteName: 'Une note de l’accord n’a pas de nom.',
    noNotes: 'L’accord ne contient aucune note.',
    fingeringLength: 'Un doigté n’a pas autant d’entrées que de trous',
  },
  fileReadFailed: 'Lecture du fichier impossible.',
  fileUnknownError: 'Erreur inattendue : le fichier n’a pas été chargé.',
  errorAt: (path) => `(à : ${path})`,
};


const en: Messages = {
  locale: 'en-GB',
  title: 'Whistle planner',
  subtitle: 'Design a six-hole whistle: key, tube, holes, then dimensions and a template to print.',
  footerLicence: 'Free software under the GNU GPL version 3 or later, with no warranty. Calculation, ratios and fingerings ported from WIDesigner.',
  footerSource: 'Source code',
  footerLicenceText: 'Licence text',
  reset: 'Reset dimensions',
  print: 'Print the workshop sheet',
  sheetTitle: 'Workshop sheet',
  sheetSource: (plan, edited) =>
    plan === null
      ? 'Dimensions with no published plan behind them.'
      : edited
        ? `Starting plan: ${plan}. Dimensions edited since.`
        : `Plan: ${plan}.`,
  dimensions: 'Dimensions (mm)',
  holes: 'Holes, measured from the blade',
  hole: 'Hole',
  holeNumber: 'No.',
  measureTitle: 'Measure your tube',
  mouthDimensions: 'Window and beak',
  foldError: 'error to fix',
  foldAssumed: (n) => `${n} assumption${n > 1 ? 's' : ''}`,
  foldReadings: (n) => `${n} interpretation${n > 1 ? 's' : ''}`,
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
  origin: { hypothese: 'assumption', calibration: 'calibration' },
  originMark: { hypothese: 'A', calibration: 'M' },
  caveats: {
    windowLengthReading: 'Interpretation: “8 x 12 to 14” read as length 8.',
    windowWidthReading: 'Interpretation: “12 to 14” read as width, lower bound.',
  },
  provisionalWarning: 'Assumptions are provisional: neither measured nor sourced. The predicted tuning depends on them.',
  outerMismatch: 'Outer diameter differs from inner diameter + 2 × wall.',
  tuning: 'Target and predicted tuning',
  planLabel: 'Starting plan (optional)',
  plans: { D: 'Low D (Gonzato, p. 14)', C: 'Low C (Gonzato, p. 15)' },
  planNone: 'No plan',
  planNoneNote: 'No plan goes with these dimensions. Choosing one replaces the dimensions and the target tuning.',
  changeTitle: { plan: 'Load the plan', key: 'Change the key', temperament: 'Change the temperament' },
  changeAccept: { plan: 'Load the plan', key: 'Change the key', temperament: 'Change the temperament' },
  changeAction: {
    plan: (name) => `Loading “${name}”`,
    key: (name) => `Changing the key to ${name}`,
    temperament: (name) => `Changing to ${name} temperament`,
  },
  changeConfirm: (action, dimensions, tuning, measures, key) => {
    const replaced = [dimensions && 'the edited dimensions', key && `the chosen key (${key})`, tuning && 'the edited target tuning'].filter(Boolean).join(' and ');
    const effects = [replaced && `replaces ${replaced}`, measures && 'clears measured frequencies']
      .filter(Boolean)
      .join(', and ');
    return `${action} ${effects}. To keep everything, cancel, then save the project.`;
  },
  captioned: (label, text) => `${label}: ${text}`,
  planCancel: 'Cancel',
  keyLabel: 'Key (lowest note)',
  noteName: (name) => displayNote(name, 'en'),
  keyName: (label, f) => `${displayNote(label, 'en')} · ${f} Hz`,
  temperamentLabel: 'Temperament',
  temperaments: { just: 'just', equal: 'equal' },
  tuningSource: (key, temp) =>
    `Target: diatonic scale on ${key}, ${temp} temperament, 6-hole whistle fingerings, A = 440 Hz.`,
  keyNote: 'The key sets the target tuning. It does not recalculate the dimensions: neither the holes nor the length change.',
  keyOptimizeLink: 'Adapt the dimensions: hole optimization (step 2)',
  keyOffPlan: (plan, planKey) => `The dimensions are still those of the plan ${plan}, made for ${planKey}.`,
  scaleButton: (plan) => `Start from the plan ${plan}, scaled`,
  scaleHelp: (ratio) =>
    `Starting point for the optimization: length and hole positions of the plan × ${ratio} (frequency ratio). Tube, diameters and window unchanged. A rule of this page, not of WIDesigner.`,
  scaleDone: 'Dimensions scaled. They are not finished dimensions: run the optimization.',
  scaleTitle: 'Replace the length and positions',
  scaleConfirm: 'The length and hole positions shown will be replaced.',
  scaleAccept: 'Replace',
  planHelp: 'Plans published by Guido Gonzato (“The Low-Tech Whistle”), for low D and low C. Loading one replaces the dimensions, the key and the target tuning.',
  keyChangeNote: 'Changing the key or the temperament replaces the target tuning; you are asked first if edits or measures would be lost.',
  airNote: (t, p, h, c, level) =>
    `Air: ${t} °C, ${p} kPa, humidity ${h} %, CO2 ${c} ppm. Blowing level ${level}. Adjustable in the advanced settings.`,
  holeToggle: (note, hole, open) => `Note ${note}, hole ${hole}: ${open ? 'open' : 'closed'}`,
  tuningMore: 'Targets, weights, add and remove (advanced)',
  centsHelp: 'Deviation: predicted note against the target; positive = higher.',
  targetHelp: 'Empty target: a note with no target frequency, no deviation computed.',
  addNote: 'Add a note',
  removeNote: 'Remove the note',
  advancedTitle: 'Air and blowing',
  stepPlanTitle: 'Key and tube',
  stepTuningTitle: 'Tuning and holes',
  stepMakeTitle: 'Make and print',
  advancedSection: 'Advanced',
  advancedContents: 'Calibration, XML, air and blowing',
  signRunning: 'calculation running',
  signError: 'error',
  signConfirm: 'confirmation needed',
  signResult: 'result available',
  signFile: 'file message',
  airHelp:
    'The air in the tube sets the speed of sound, hence every note. Default: blown air. On an example PVC tube, room air lowers the predicted tuning by about 11 cents.',
  airBlown: 'Blown air (default)',
  airAmbient: 'Room air',
  temperature: 'Temperature (°C)',
  pressure: 'Pressure (kPa)',
  humidity: 'Relative humidity (%)',
  co2: 'CO2 (ppm)',
  blowingLevel: 'Blowing level (0 to 10)',
  blowingHelp: 'The blowing level (0 to 10) places each note in its playing range. Default: 5.',
  note: 'Note',
  fingering: 'Fingering',
  fingeringHelp: '● closed, ○ open, from blade to foot. Click a hole to open or close it.',
  target: 'Target (Hz)',
  predicted: 'Predicted (Hz)',
  cents: 'Deviation (cents)',
  noRange: 'no playing range',
  noRangeCount: (n) => `Notes without a playing range: ${n}.`,
  issues: {
    notPositive: 'A dimension is empty, zero or negative.',
    boreOrder: 'Length and plug do not make a valid tube.',
    holeOrder: 'Holes must be in order from the blade.',
    holeOutside: 'A hole is outside the tube.',
    fingeringLength: 'Fingerings do not match the number of holes.',
    targetFrequency: 'A target frequency is zero or negative.',
    air: 'An air parameter is out of range (positive pressure, humidity from 0 to 100 %).',
  },
  calculationFailed: 'The calculation failed for these dimensions.',
  plateTitle: 'Plate: body and holes',
  diagramNote: 'Dimensions in mm. A diagram, not a 1:1 template.',
  plateNote: 'Tube seen from above.',
  blade: 'blade',
  windowWidthShort: 'width',
  windowLengthShort: 'length',
  boreShort: 'bore',
  outerShort: 'outer',
  plugToFoot: 'Plug-to-foot total',
  plugAt: 'Plug at',
  overviewTitle: 'Plate: overview',
  overviewNote: 'Whole whistle, beak at the top. Main dimensions.',
  beakNotModelled: 'beak: not modelled',
  windwayShort: 'windway',
  bladeToFoot: 'Blade to foot',
  footLabel: 'foot',
  mouthTitle: 'Plate: beak in section',
  mouthNote:
    'Longitudinal section, upstream on the left, origin 0 at the blade. The beak (plug included) is not modelled; the vertical position of the windway in the tube is not in the model.',
  windowTitle: 'Plate: window and windway',
  windowNote: 'Window seen from above, windway in cross-section.',
  topView: 'Top view',
  crossSection: 'Windway cross-section',
  plugFace: 'plug face',
  plugRecessShort: 'set-back',
  windwayHeightShort: 'height',
  bladeAngleNotModelled: 'blade angle: not modelled',
  windwayWidthNotModelled: 'width: not modelled',
  windowHeightNote: (v) => `Window height ${v}: a calculation parameter, not drawn.`,
  stepsTitle: 'Plate: cuts and drilling by step',
  tableTitle: 'Table of dimensions (mm)',
  tableMark: 'Mark',
  tableFromBlade: 'From the blade',
  tableOther: 'Tube, window and beak',
  stepsNote:
    'Four steps in making order. All dimensions are measured from the blade (0). Steps 2 and 3 are enlarged.',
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
    'The outer diameter is an assumption, not a measurement: measure the tube and enter it before drilling.',
  templatePaperNote: 'Paper thickness is not accounted for.',
  templateNoFit: 'The band is too wide for an A4 page: the template is unusable for this diameter.',
  templateSeam: 'paper seam',
  templateAxis: 'hole axis',
  templateWindow: 'window',
  templateJoinNext: (page) => `join page ${page}`,
  templateJoinPrevious: (page) => `join page ${page}`,
  templateFromBlade: 'dimensions from the blade (0), in mm',
  weight: 'Weight',
  weightHelp: 'Weight: importance of the note in the optimization. Empty = 1, 0 or negative = note ignored.',
  optimizeTitle: 'Hole optimization',
  optimizeIntro:
    'Searches the hole dimensions that bring the predicted tuning closer to the target (bounds in mm). It starts from the dimensions shown: if they are far from the chosen key, the result can be poor. Check the deviations and the length before applying.',
  optimizeMode: 'What to vary',
  optimizeModes: {
    size: 'Hole size (length unchanged)',
    position: 'Hole position and length',
    both: 'Hole size, position and length',
  },
  boundsTitle: 'Bounds (mm)',
  boundsHelp: 'Pre-filled with the "low whistle" profile. Editable.',
  boundsHelpJava: 'Pre-filled with the profile saved in the opened project, narrower than "low whistle". Editable.',
  boundsDefault: 'Default bounds',
  boundsBad: 'Each lower bound must be below its upper bound.',
  boundMin: 'Min',
  boundMax: 'Max',
  boundLength: 'Blade-to-foot length',
  boundGap: (hole, last) => (last ? `Hole ${hole} → foot` : `Hole ${hole} → hole ${hole + 1}`),
  boundDiameter: (hole) => `Hole ${hole} diameter`,
  optimizeRun: 'Run',
  optimizeStop: 'Stop',
  optimizeRunning: (done, max) => `Evaluations: ${done} (limit ${max})`,
  optimizeStopped: 'Calculation stopped: no result, dimensions unchanged.',
  optimizeStopNote: 'Stop interrupts the calculation and loses any partial result.',
  optimizeInvalid: 'Fix the dimensions or the tuning first: the calculation is impossible.',
  optimizeFailed: 'The optimization failed.',
  engineBlowingLevel: 'The blowing level must be an integer from 0 to 10.',
  engineBounds: 'The bounds are not valid: right number of values, minimum below maximum.',
  engineMeasures: 'The number of measures does not match the number of notes.',
  engineUnexpected: 'Unexpected calculation error (original message, in English):',
  optimizeNotConverged: 'The optimizer did not succeed: dimensions unchanged.',
  optimizeClamp: 'A dimension outside the bounds is moved into them before the calculation: the "before" error is that of this point.',
  resultTitle: 'Result',
  normBefore: 'Error before',
  normAfter: 'Error after',
  normHelp: 'Weighted sum of squared errors, in cents².',
  evaluationsLabel: 'Evaluations',
  centsBefore: 'Before (cents)',
  centsAfter: 'After (cents)',
  predictedAfter: 'Predicted after (Hz)',
  optimizeApply: 'Apply',
  optimizeUndo: 'Restore previous dimensions',
  optimizeApplied: 'Dimensions applied.',
  optimizeStale: 'The dimensions or the tuning changed since this run: run it again.',
  optimizeRounding: 'Applied dimensions are rounded to 0.01 mm.',
  boundTouched: (label, side, value, bound) =>
    `${label}: ${value} mm, at the ${side === 'max' ? 'upper' : 'lower'} bound (${bound} mm).`,
  boundTouchedNote:
    'A value at a bound (within 0.01 mm) may mean the model or the bounds need a second look.',
  calibrateTitle: 'Calibration from measurements',
  calibrateIntro:
    'Fits the window height and/or beta so that the predicted playing limits approach those you measured on the real whistle. Beta is a unitless coefficient of the mouthpiece gain: it acts on the predicted minimum playable frequency and, through it, on the predicted tuning.',
  calibrateMode: 'What to calibrate',
  calibrateModes: { window: 'Window height', beta: 'Beta', both: 'Both (combined)' },
  calibrateModeUses: {
    window: 'Uses the measured maximum frequency of each note.',
    beta: 'Uses the measured minimum frequency of each note.',
    both: 'Uses the measured minimum and maximum frequencies.',
  },
  calibrateBounds: (window, beta) => `Engine bounds: window height ${window} mm, beta ${beta}.`,
  measuresTitle: 'Measured frequencies',
  measuresHelp: 'In Hz, per note. Empty field: in "window height" or "beta" mode the note is ignored; in combined mode a note with no measure at all is compared with its target frequency. Columns the choice above does not use are greyed out. The measures are saved in the project; an imported tuning XML with fmin and fmax fills them.',
  measuredMin: 'Measured min. (Hz)',
  measuredMax: 'Measured max. (Hz)',
  measuredPositive: 'A measured frequency must be strictly positive (in Hz).',
  weightInteger: 'The weight must be an integer: the value entered was rounded.',
  exportFailed: 'Export or save failed: the data cannot be written.',
  measuredNone: 'Enter at least one measured frequency that the choice above uses.',
  calibrateFailed: 'The calibration failed.',
  calibrateNotConverged: 'The calibrator did not succeed: values unchanged.',
  calibrateParams: 'Calibrated values',
  paramBefore: 'Before',
  paramAfter: 'After',
  paramWindowHeight: 'Window height (mm)',
  paramBeta: 'Beta (no unit)',
  fminBefore: 'Min. before (Hz)',
  fminAfter: 'Min. after (Hz)',
  fmaxBefore: 'Max. before (Hz)',
  fmaxAfter: 'Max. after (Hz)',
  calibrateApply: 'Apply',
  calibrateApplied: 'Values applied (origin "calibration").',
  calibrateUndo: 'Restore previous values',
  calibrateStale: 'The dimensions, tuning, air or measurements changed since this run: run it again.',
  calibrateRounding: 'Applied: window height rounded to 0.01 mm, beta to 0.001.',
  calibrateOrigin:
    'Calibrated values are marked "M" (calibration): they are computed from your measured frequencies.',
  filesTitle: 'Files',
  filesIntro:
    'The JSON project keeps everything: dimensions and origins, plan, key, temperament, tuning and weights, air, blowing level, optimization mode and bounds. The XML is the WIDesigner format.',
  projectName: 'Project name',
  projectSave: 'Save project (JSON)',
  projectOpen: 'Open project (JSON)',
  projectSaved: (file) => `Project saved: ${file}.`,
  projectOpened: (file) => `Project opened: ${file}.`,
  projectBoundsIgnored: 'The bounds in the file do not match the mode or the number of holes: default bounds restored.',
  resume: 'Resume the last project',
  resumeNote: 'The automatic save stays in this browser.',
  xmlTitle: 'WIDesigner XML',
  xmlIntro:
    'Export writes two files (instrument and tuning).',
  xmlExportInstrument: 'Export instrument (XML)',
  xmlExportTuning: 'Export tuning (XML)',
  xmlImportInstrument: 'Import instrument (XML)',
  xmlImportTuning: 'Import tuning (XML)',
  xmlExported: (file) => `File written: ${file}.`,
  xmlImportedInstrument: (file) => `Instrument imported: ${file}.`,
  xmlImportedTuning: (file, notes) => `Tuning imported: ${file} (${notes} notes).`,
  measuresDropped: 'The target notes changed: measured frequencies of the calibration were cleared.',
  xmlTuningHoles: (a, b) =>
    `The imported tuning has ${a} holes, the instrument has ${b}: the calculation reports the mismatch until they agree.`,
  xmlReplaces: 'Importing replaces the current dimensions or tuning.',
  lostTitle: 'Fields in the file that the model does not keep (lost on import):',
  lostItems: {
    fippleFactor: 'fipple factor',
    holeName: 'hole names',
    holeInnerCurvatureRadius: 'hole inner curvature radius',
    borePointName: 'bore point names',
    intermediateBorePoints: 'intermediate bore points',
    boreTaper: 'bore taper (the foot diameter is kept all along)',
    openEnd: 'open-end flag of the fingerings',
  },
  taperTitle: 'Non-cylindrical bore',
  taperText:
    'This file has a bore whose diameter changes (tapered head). The model has a single diameter. Simplifying keeps the foot diameter for the whole bore: the acoustic calculation CHANGES, and the predicted notes will not be those of the instrument described in the file.',
  taperConfirm: 'Simplify and import',
  taperCancel: 'Cancel',
  projectErrors: {
    notJson: 'This file is not JSON.',
    notProject: 'This file is not a project of this planner.',
    versionMissing: 'The file does not state its version.',
    versionUnsupported: 'Unsupported project version',
    fieldMissing: 'Missing field',
    fieldType: 'Wrong field type',
    fieldValue: 'Value not allowed',
  },
  xmlErrors: {
    xml: 'This file is not valid WIDesigner XML',
    noMouthpiece: 'The instrument has no mouthpiece.',
    missingField: 'Missing element in the instrument',
    mouthpiecePosition: 'The mouthpiece must be at position 0.',
    noHoles: 'The instrument has no holes: the wall thickness comes from the hole height.',
    holeHeights: 'The holes have different heights: the model has a single wall thickness.',
    boreStart: 'The first bore point is inside the window.',
    boreNotCylindrical: 'The bore is not cylindrical.',
    noteName: 'A note of the tuning has no name.',
    noNotes: 'The tuning has no notes.',
    fingeringLength: 'A fingering does not have as many entries as holes',
  },
  fileReadFailed: 'The file could not be read.',
  fileUnknownError: 'Unexpected error: the file was not loaded.',
  errorAt: (path) => `(at: ${path})`,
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

/** What a worker reports about an error: the code of a RunError, the issue codes of a DesignError. */
export interface EngineErrorInfo {
  message: string;
  code?: RunErrorCode | undefined;
  /** Issue codes, or codes with the hole number (1 = nearest the blade) when known. */
  issues?: (string | { code: string; hole?: number | undefined })[] | undefined;
}

/**
 * Translates an engine error by its code. Without a known code the English engine message is
 * shown after a translated lead-in (fallback).
 */
export function describeEngineError(info: EngineErrorInfo, t: Messages): string {
  if (info.code === 'blowingLevel') return t.engineBlowingLevel;
  if (info.code === 'bounds') return t.engineBounds;
  if (info.code === 'measures') return t.engineMeasures;
  if (info.issues !== undefined && info.issues.length > 0) {
    const known = t.issues as Record<string, string>;
    // One line per distinct (code, hole): the same issue is not repeated.
    const lines = info.issues.map((i) => {
      const code = typeof i === 'string' ? i : i.code;
      const hole = typeof i === 'string' ? undefined : i.hole;
      return `${known[code] ?? code}${hole ? ` (${t.hole} ${hole})` : ''}`;
    });
    return [...new Set(lines)].join(' ');
  }
  return `${t.engineUnexpected} ${info.message}`;
}
