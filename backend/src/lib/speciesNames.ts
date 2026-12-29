/**
 * The official names for a species code. Lookups cached or stored for everyone must use these rather
 * than names sent by the client, or a caller could attach another article's photos or text to a bird.
 */
export function findSpeciesNames(
  taxonomy: Array<{ speciesCode: string; comName: string; sciName: string }>,
  speciesCode: string,
): { comName: string; sciName: string } | null {
  const match = taxonomy.find(t => t.speciesCode === speciesCode);
  return match ? { comName: match.comName, sciName: match.sciName } : null;
}
