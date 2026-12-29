/**
 * Pure functions for Life List Selections rounds: every selected bird is asked
 * once, in random order, before any bird is repeated.
 */

import type { QuestionType } from '../routes/quiz';
import type { Candidate, PoolSpecies } from './candidateLogic';

interface TaxonomyEntry {
  comName: string;
  sciName: string;
  familySciName: string;
  familyComName: string;
  order: string;
}

/**
 * Turns "speciesCode:questionType" keys into candidates. Species come straight from the
 * taxonomy, so a selected bird is eligible whether or not it was sighted recently.
 * Unknown species are dropped.
 */
export function buildSelectionCandidates(
  keys: string[],
  taxonomy: Map<string, TaxonomyEntry>,
  orderComNames: Record<string, string>,
): Candidate[] {
  return keys.flatMap(key => {
    const [speciesCode, type] = key.split(':');
    const tax = taxonomy.get(speciesCode);
    if (!tax || !type) return [];
    const species: PoolSpecies = {
      speciesCode,
      comName: tax.comName,
      sciName: tax.sciName,
      tax: {
        familySciName: tax.familySciName,
        familyComName: tax.familyComName,
        order:         tax.order,
        orderComName:  orderComNames[tax.order],
      },
    };
    return [{ species, type: type as QuestionType, weight: 1 }];
  });
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Deals `target` questions in passes. Each pass asks every bird once in a fresh random order, so
 * any leading slice of the result is as even as possible. A bird's question types are also used
 * up in random order before one repeats, and a bird is never asked twice in a row across passes
 * (unless it is the only one).
 */
export function pickSelectionRound(
  candidates: Candidate[],
  target: number,
  random: () => number = Math.random,
): Candidate[] {
  const bySpecies = new Map<string, Candidate[]>();
  for (const c of candidates) {
    const list = bySpecies.get(c.species.speciesCode);
    if (list) list.push(c); else bySpecies.set(c.species.speciesCode, [c]);
  }
  if (bySpecies.size === 0) return [];

  const typeDecks = new Map([...bySpecies].map(([code, list]) => [code, shuffle(list, random)]));
  const picked: Candidate[] = [];

  for (let pass = 0; picked.length < target; pass++) {
    const order = shuffle([...bySpecies.keys()], random);
    const previous = picked[picked.length - 1]?.species.speciesCode;
    if (order.length > 1 && order[0] === previous) order.push(order.shift()!);
    for (const code of order) {
      if (picked.length >= target) break;
      const deck = typeDecks.get(code)!;
      picked.push(deck[pass % deck.length]);
    }
  }
  return picked;
}
