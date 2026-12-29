import { describe, it, expect } from 'vitest';
import { buildSelectionCandidates, pickSelectionRound } from './selectionRound';

const tax = (code: string) => ({
  comName: `${code} common`, sciName: `Genus ${code}`,
  familySciName: 'Fam', familyComName: 'Family', order: 'Ord',
});
const taxonomy = new Map(['a', 'b', 'c', 'd', 'e'].map(c => [c, tax(c)]));
const build = (...keys: string[]) => buildSelectionCandidates(keys, taxonomy, { Ord: 'Order name' });
const codesOf = (picked: ReturnType<typeof build>) => picked.map(c => c.species.speciesCode);

describe('buildSelectionCandidates', () => {
  it('builds a candidate per key from the taxonomy alone', () => {
    const [c] = build('a:image-latin');
    expect(c.type).toBe('image-latin');
    expect(c.species.sciName).toBe('Genus a');
    expect(c.species.tax?.orderComName).toBe('Order name');
  });

  it('drops unknown species', () => {
    expect(codesOf(build('a:image', 'zzz:image'))).toEqual(['a']);
  });
});

describe('pickSelectionRound', () => {
  it('returns nothing for an empty selection', () => {
    expect(pickSelectionRound([], 10)).toEqual([]);
  });

  it('asks every bird once before any repeats', () => {
    const pool = build('a:image', 'b:image', 'c:image', 'd:image', 'e:image');
    for (let run = 0; run < 50; run++) {
      const codes = codesOf(pickSelectionRound(pool, 15));
      expect(codes).toHaveLength(15);
      for (let i = 0; i < 15; i += 5) expect(new Set(codes.slice(i, i + 5)).size).toBe(5);
    }
  });

  it('never asks the same bird twice in a row', () => {
    const pool = build('a:image', 'b:image', 'c:image');
    for (let run = 0; run < 50; run++) {
      const codes = codesOf(pickSelectionRound(pool, 15));
      expect(codes.some((c, i) => i > 0 && c === codes[i - 1])).toBe(false);
    }
  });

  it('gives a bird with several question types no extra turns, and rotates its types', () => {
    const pool = build('a:image', 'a:song', 'b:image');
    for (let run = 0; run < 50; run++) {
      const picked = pickSelectionRound(pool, 4);
      const a = picked.filter(c => c.species.speciesCode === 'a');
      expect(a).toHaveLength(2);
      expect(new Set(a.map(c => c.type)).size).toBe(2);
    }
  });

  it('takes a sample without repeats when there are more birds than questions', () => {
    const pool = build('a:image', 'b:image', 'c:image', 'd:image', 'e:image');
    expect(new Set(codesOf(pickSelectionRound(pool, 3))).size).toBe(3);
  });

  it('repeats a single selected bird to fill the round', () => {
    expect(codesOf(pickSelectionRound(build('a:image'), 3))).toEqual(['a', 'a', 'a']);
  });
});
