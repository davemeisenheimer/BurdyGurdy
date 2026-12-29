import { describe, it, expect } from 'vitest';
import { findSpeciesNames } from './speciesNames';

const taxonomy = [
  { speciesCode: 'amerob', comName: 'American Robin', sciName: 'Turdus migratorius', order: 'Passeriformes' },
];

describe('findSpeciesNames', () => {
  it('returns only the official names', () => {
    expect(findSpeciesNames(taxonomy, 'amerob')).toEqual({ comName: 'American Robin', sciName: 'Turdus migratorius' });
  });
  it('returns null for an unknown code', () => {
    expect(findSpeciesNames(taxonomy, 'nope')).toBeNull();
  });
});
