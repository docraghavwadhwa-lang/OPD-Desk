import REGIONAL_TEXT from './regionalText.json';

export interface RegionalLanguage {
  code: string;
  name: string;
  native: string;
  /** Google Fonts family that renders this script */
  font: string;
  rtl?: boolean;
}

/** English-only plus the 22 scheduled languages of India (Hindi first, it's the default). */
export const ENGLISH_ONLY = 'none';

export const REGIONAL_LANGUAGES: RegionalLanguage[] = [
  { code: 'hi', name: 'Hindi', native: 'हिंदी', font: 'Noto Sans Devanagari' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', font: 'Noto Sans Bengali' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', font: 'Noto Sans Bengali' },
  { code: 'brx', name: 'Bodo', native: 'बड़ो', font: 'Noto Sans Devanagari' },
  { code: 'doi', name: 'Dogri', native: 'डोगरी', font: 'Noto Sans Devanagari' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', font: 'Noto Sans Gujarati' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', font: 'Noto Sans Kannada' },
  { code: 'ks', name: 'Kashmiri', native: 'کٲشُر', font: 'Noto Naskh Arabic', rtl: true },
  { code: 'kok', name: 'Konkani', native: 'कोंकणी', font: 'Noto Sans Devanagari' },
  { code: 'mai', name: 'Maithili', native: 'मैथिली', font: 'Noto Sans Devanagari' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', font: 'Noto Sans Malayalam' },
  { code: 'mni', name: 'Manipuri', native: 'মৈতৈলোন্', font: 'Noto Sans Bengali' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', font: 'Noto Sans Devanagari' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', font: 'Noto Sans Devanagari' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', font: 'Noto Sans Oriya' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', font: 'Noto Sans Gurmukhi' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', font: 'Noto Sans Devanagari' },
  { code: 'sat', name: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ', font: 'Noto Sans Ol Chiki' },
  { code: 'sd', name: 'Sindhi', native: 'سنڌي', font: 'Noto Naskh Arabic', rtl: true },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', font: 'Noto Sans Tamil' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', font: 'Noto Sans Telugu' },
  { code: 'ur', name: 'Urdu', native: 'اردو', font: 'Noto Nastaliq Urdu', rtl: true },
];

export const DEFAULT_REGIONAL_LANGUAGE = 'hi';

export const getRegionalLanguage = (code?: string | null): RegionalLanguage | null => {
  const c = code ?? DEFAULT_REGIONAL_LANGUAGE;
  if (c === ENGLISH_ONLY) return null;
  return REGIONAL_LANGUAGES.find((l) => l.code === c) ?? REGIONAL_LANGUAGES[0];
};

const TABLE = REGIONAL_TEXT as Record<string, Record<string, string>>;

/**
 * Regional translation of a preset line (advice id, lab-prerequisite id, or `timing:<label>`).
 * Hindi keeps the hand-written text already in the presets.
 */
export const regionalText = (code: string | undefined | null, key: string, hindi?: string): string => {
  const lang = getRegionalLanguage(code);
  if (!lang) return '';
  if (lang.code === 'hi') return hindi || '';
  return TABLE[lang.code]?.[key] || '';
};

const loaded = new Set<string>();

/** Loads the script's font on demand and points `.font-devanagari` / `.font-regional` at it. */
export const applyRegionalFont = (code?: string | null) => {
  if (typeof document === 'undefined') return;
  const lang = getRegionalLanguage(code) ?? REGIONAL_LANGUAGES[0];
  if (!loaded.has(lang.font)) {
    loaded.add(lang.font);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${lang.font.replace(/ /g, '+')}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }
  document.documentElement.style.setProperty('--regional-font', `'${lang.font}'`);
};

/** Loads every script's font stylesheet (files download only for glyphs actually shown). */
export const loadAllRegionalFonts = () => {
  if (typeof document === 'undefined' || loaded.has('__all__')) return;
  loaded.add('__all__');
  const fams = Array.from(new Set(REGIONAL_LANGUAGES.map((l) => l.font)));
  fams.forEach((f) => loaded.add(f));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${fams.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;600`).join('&')}&display=swap`;
  document.head.appendChild(link);
};
