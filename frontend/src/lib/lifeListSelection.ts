/**
 * Pure rules for Life List Selections: which birds can be picked, when a selection
 * still applies, and which questions a selection round may ask.
 */

import type { BirdProgress, GameMode, QuestionType } from '../types';
import type { QuizConfigPrefs } from './settings';

export interface LifeListSelection {
  selectionMode: 'all' | 'custom';
  selectedSpeciesCodes: string[];
  selectedFamilies: string[];
  selectedOrders: string[];
  /** Base question types that were active when the selection was made. */
  selectionTypes: QuestionType[];
}

export const EMPTY_SELECTION: LifeListSelection = {
  selectionMode: 'all',
  selectedSpeciesCodes: [],
  selectedFamilies: [],
  selectedOrders: [],
  selectionTypes: [],
};

function hasPicks(s: LifeListSelection): boolean {
  return s.selectedSpeciesCodes.length > 0 || s.selectedFamilies.length > 0 || s.selectedOrders.length > 0;
}

/**
 * Flips a custom selection back to All Birds when it no longer fits the active question types,
 * i.e. when any type it was made for has been removed. Adding types keeps the selection.
 * The picks themselves are kept so the selection screen can offer them again.
 *
 * Selections saved before types were recorded have no selectionTypes, and flip too.
 */
export function selectionForTypes(selection: LifeListSelection, activeTypes: readonly string[]): LifeListSelection {
  if (selection.selectionMode !== 'custom') return selection;
  const stillApplies = hasPicks(selection)
    && selection.selectionTypes.length > 0
    && selection.selectionTypes.every(t => activeTypes.includes(t));
  return stillApplies ? selection : { ...selection, selectionMode: 'all' };
}

/** Reads the selection out of saved quiz prefs, filling defaults and applying selectionForTypes. */
export function selectionFromPrefs(prefs: QuizConfigPrefs): LifeListSelection {
  const selection: LifeListSelection = {
    selectionMode:        prefs.selectionMode        ?? 'all',
    selectedSpeciesCodes: prefs.selectedSpeciesCodes ?? [],
    selectedFamilies:     prefs.selectedFamilies     ?? [],
    selectedOrders:       prefs.selectedOrders       ?? [],
    selectionTypes:       (prefs.selectionTypes      ?? []) as QuestionType[],
  };
  // Prefs without question types mean the defaults are in use, so there is nothing to compare with.
  return selectionForTypes(selection, prefs.questionTypes ?? selection.selectionTypes);
}

/** Selection rounds always record progress, whatever learning mode is set for All Birds. */
export function effectiveMode(mode: GameMode, selectionMode: 'all' | 'custom'): GameMode {
  return selectionMode === 'custom' ? 'adaptive' : mode;
}

/** The progress records that can be offered for selection: not excluded, and in one of the given types. */
export function selectableRecords(records: BirdProgress[], types: readonly QuestionType[]): BirdProgress[] {
  return records.filter(r => !r.excluded && types.includes(r.questionType));
}

/**
 * Returns the "speciesCode:questionType" keys a selection round may ask.
 *
 * A bird counts as selected if it was selectable when the selection was made (it has a record in
 * one of selectionTypes) and is picked directly or through its family or order. It is then asked
 * in every active type it has a record for. activeTypes includes any enabled answer variants.
 */
export function selectionQuestionKeys(
  records: BirdProgress[],
  selection: LifeListSelection,
  activeTypes: readonly QuestionType[],
): string[] {
  const codes    = new Set(selection.selectedSpeciesCodes);
  const families = new Set(selection.selectedFamilies);
  const orders   = new Set(selection.selectedOrders);

  // Newly seeded records can lack taxonomy, so a match on any of the bird's records counts.
  const picked = new Set(
    records
      .filter(r => codes.has(r.speciesCode)
        || (!!r.familySciName && families.has(r.familySciName))
        || (!!r.order && orders.has(r.order)))
      .map(r => r.speciesCode),
  );
  const selectable = new Set(selectableRecords(records, selection.selectionTypes).map(r => r.speciesCode));

  return selectableRecords(records, activeTypes)
    .filter(r => picked.has(r.speciesCode) && selectable.has(r.speciesCode))
    .map(r => `${r.speciesCode}:${r.questionType}`);
}
