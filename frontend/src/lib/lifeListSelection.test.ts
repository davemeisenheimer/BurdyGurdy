import { describe, it, expect } from 'vitest';
import {
  EMPTY_SELECTION, effectiveMode, selectableRecords, selectionForTypes, selectionFromPrefs, selectionQuestionKeys,
} from './lifeListSelection';
import type { LifeListSelection } from './lifeListSelection';
import type { BirdProgress, QuestionType } from '../types';

function rec(speciesCode: string, questionType: QuestionType, extra: Partial<BirdProgress> = {}): BirdProgress {
  return {
    speciesCode, questionType, comName: speciesCode,
    correct: 0, incorrect: 0, lastAsked: 0, weight: 1,
    favourited: false, excluded: false, masteryLevel: 0, consecutiveCorrect: 0,
    ...extra,
  };
}

function sel(extra: Partial<LifeListSelection> = {}): LifeListSelection {
  return { ...EMPTY_SELECTION, selectionMode: 'custom', selectedSpeciesCodes: ['a'], selectionTypes: ['image'], ...extra };
}

describe('selectionForTypes', () => {
  it('stays on the selection when a type is added', () => {
    expect(selectionForTypes(sel(), ['image', 'song']).selectionMode).toBe('custom');
  });

  it('flips to All Birds when the type it was made for is removed, keeping the picks', () => {
    const result = selectionForTypes(sel(), ['song']);
    expect(result.selectionMode).toBe('all');
    expect(result.selectedSpeciesCodes).toEqual(['a']);
  });

  it('flips when any one of several original types is removed', () => {
    expect(selectionForTypes(sel({ selectionTypes: ['image', 'song'] }), ['image']).selectionMode).toBe('all');
  });

  it('flips selections with no recorded types or no picks', () => {
    expect(selectionForTypes(sel({ selectionTypes: [] }), ['image']).selectionMode).toBe('all');
    expect(selectionForTypes(sel({ selectedSpeciesCodes: [] }), ['image']).selectionMode).toBe('all');
  });

  it('leaves All Birds alone', () => {
    expect(selectionForTypes(EMPTY_SELECTION, ['image'])).toBe(EMPTY_SELECTION);
  });
});

describe('selectionFromPrefs', () => {
  it('defaults to All Birds', () => {
    expect(selectionFromPrefs({})).toEqual(EMPTY_SELECTION);
  });

  it('flips a selection saved before types were recorded, keeping the picks', () => {
    const result = selectionFromPrefs({ selectionMode: 'custom', selectedFamilies: ['Corvidae'], questionTypes: ['image'] });
    expect(result.selectionMode).toBe('all');
    expect(result.selectedFamilies).toEqual(['Corvidae']);
  });

  it('keeps a selection when no question types are saved', () => {
    expect(selectionFromPrefs({ selectionMode: 'custom', selectedSpeciesCodes: ['a'], selectionTypes: ['image'] }).selectionMode).toBe('custom');
  });
});

describe('effectiveMode', () => {
  it('records progress for selections even when Random is set', () => {
    expect(effectiveMode('random', 'custom')).toBe('adaptive');
    expect(effectiveMode('random', 'all')).toBe('random');
    expect(effectiveMode('adaptive', 'all')).toBe('adaptive');
  });
});

describe('selectableRecords', () => {
  it('offers only birds with a non-excluded record in a selected type', () => {
    const records = [rec('a', 'image'), rec('b', 'song'), rec('c', 'image', { excluded: true })];
    expect(selectableRecords(records, ['image']).map(r => r.speciesCode)).toEqual(['a']);
  });
});

describe('selectionQuestionKeys', () => {
  it('includes mastered and never-asked birds alike', () => {
    const records = [rec('a', 'image', { isMastered: true }), rec('b', 'image'), rec('c', 'image')];
    expect(selectionQuestionKeys(records, sel({ selectedSpeciesCodes: ['a', 'b'] }), ['image'])).toEqual(['a:image', 'b:image']);
  });

  it('asks a bird only in the types it has a record for', () => {
    const records = [rec('a', 'image'), rec('b', 'image'), rec('b', 'song')];
    expect(selectionQuestionKeys(records, sel({ selectedSpeciesCodes: ['a', 'b'] }), ['image', 'song']))
      .toEqual(['a:image', 'b:image', 'b:song']);
  });

  it('includes enabled answer variants', () => {
    const records = [rec('a', 'image'), rec('a', 'image-latin')];
    expect(selectionQuestionKeys(records, sel(), ['image', 'image-latin'])).toEqual(['a:image', 'a:image-latin']);
  });

  it('resolves families and orders, matching taxonomy on any of the bird\'s records', () => {
    const records = [
      rec('a', 'image'), rec('a', 'song', { familySciName: 'Corvidae' }),
      rec('b', 'image', { order: 'Piciformes' }),
      rec('c', 'image', { familySciName: 'Paridae' }),
    ];
    const s = sel({ selectedSpeciesCodes: [], selectedFamilies: ['Corvidae'], selectedOrders: ['Piciformes'] });
    expect(selectionQuestionKeys(records, s, ['image'])).toEqual(['a:image', 'b:image']);
  });

  it('leaves out family members that were not selectable in the types the selection was made for', () => {
    const records = [
      rec('a', 'image', { familySciName: 'Corvidae' }),
      rec('b', 'song',  { familySciName: 'Corvidae' }),
    ];
    const s = sel({ selectedSpeciesCodes: [], selectedFamilies: ['Corvidae'] });
    expect(selectionQuestionKeys(records, s, ['image', 'song'])).toEqual(['a:image']);
  });

  it('never asks excluded birds', () => {
    expect(selectionQuestionKeys([rec('a', 'image', { excluded: true })], sel(), ['image'])).toEqual([]);
  });
});
