/**
 * Images that Wikipedia templates add to many bird articles but that don't show the article's bird.
 * The main offender is the "Bird song" box (Template:Birdsong), whose icon is a Dickcissel.
 */

/**
 * Files known to have been used as the box's icon. Wikipedia swaps the file from time to time;
 * services/wikipedia.ts looks up the current one, and this list also cleans photos already stored.
 */
const KNOWN_TEMPLATE_IMAGES = [
  'Spiza_americana_male_94_231051626_13e01e8125_o_cropped_flipped.png',
  'Dickcissel_(48404080461)_transparent_crop.png',
];

/** Wikipedia writes file names with or without "File:", and with spaces or underscores. */
export function normaliseFileName(title: string): string {
  return title.replace(/^File:/i, '').trim().replace(/ /g, '_');
}

const KNOWN = new Set(KNOWN_TEMPLATE_IMAGES);

/** `current` holds normalised names of the images the templates use right now. */
export function isTemplateImage(title: string, current: ReadonlySet<string> = new Set()): boolean {
  const name = normaliseFileName(title);
  return KNOWN.has(name) || current.has(name);
}

/**
 * Reads the image names out of a MediaWiki `action=parse&prop=images` response.
 * Resolves to null when the response isn't usable, as opposed to an empty set: no images.
 */
export function parseTemplateImages(data: unknown): Set<string> | null {
  const images = (data as { parse?: { images?: unknown } } | null)?.parse?.images;
  if (!Array.isArray(images)) return null;
  return new Set(images.filter((i): i is string => typeof i === 'string').map(normaliseFileName));
}
