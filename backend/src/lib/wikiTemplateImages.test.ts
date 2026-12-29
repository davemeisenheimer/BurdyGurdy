import { describe, it, expect } from 'vitest';
import { isTemplateImage, normaliseFileName, parseTemplateImages } from './wikiTemplateImages';

describe('normaliseFileName', () => {
  it('drops the File: prefix and uses underscores', () => {
    expect(normaliseFileName('File:Hooded Merganser pair.JPG')).toBe('Hooded_Merganser_pair.JPG');
    expect(normaliseFileName('Hooded_Merganser_pair.JPG')).toBe('Hooded_Merganser_pair.JPG');
  });
});

describe('isTemplateImage', () => {
  it('matches both known Dickcissel icons, however the name is written', () => {
    expect(isTemplateImage('File:Dickcissel_(48404080461)_transparent_crop.png')).toBe(true);
    expect(isTemplateImage('Dickcissel (48404080461) transparent crop.png')).toBe(true);
    expect(isTemplateImage('Spiza_americana_male_94_231051626_13e01e8125_o_cropped_flipped.png')).toBe(true);
  });

  it('keeps real photos, including real Dickcissel ones', () => {
    expect(isTemplateImage('File:Hooded_Merganser_pair.JPG')).toBe(false);
    expect(isTemplateImage('File:Dickcissel.jpg')).toBe(false);
  });

  it('matches an icon that is only in the current list', () => {
    expect(isTemplateImage('File:New_icon.png')).toBe(false);
    expect(isTemplateImage('File:New_icon.png', new Set(['New_icon.png']))).toBe(true);
  });
});

describe('parseTemplateImages', () => {
  it('reads and normalises the image names', () => {
    expect(parseTemplateImages({ parse: { images: ['New icon.png'] } })).toEqual(new Set(['New_icon.png']));
  });

  it('tells no images apart from an unusable response', () => {
    expect(parseTemplateImages({ parse: { images: [] } })).toEqual(new Set());
    expect(parseTemplateImages({ error: { code: 'x' } })).toBeNull();
    expect(parseTemplateImages('<html>')).toBeNull();
    expect(parseTemplateImages(null)).toBeNull();
  });
});
