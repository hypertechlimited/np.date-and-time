/**
 * Nepali (नेपाली) Devanagari numerals and UI localization helpers.
 *
 * @module i18n
 */

const DEV_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'] as const;

export type Locale = 'en' | 'ne';

/**
 * Convert ASCII digits inside any string or number to Devanagari numerals.
 */
export function toDevanagariDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => DEV_DIGITS[Number(d)]);
}

/**
 * Convert Devanagari numerals back to ASCII digits.
 */
export function fromDevanagariDigits(value: string): string {
  return value.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d as (typeof DEV_DIGITS)[number])));
}

export const UI_STRINGS: Record<Locale, Record<string, string>> = {
  en: {
    brand: 'nMiti 2.0',
    navToday: 'Today',
    navMonth: 'Month',
    navConvert: 'Convert',
    navFestivals: 'Festivals',
    navSky: 'Sky & Jyotish',
    navAccuracy: 'Accuracy',
    inspectProof: 'Inspect Proof',
    todayKicker: 'Today in Nepal',
    fiveLimbs: 'Five limbs of Panchang',
    sunrise: 'Sunrise',
    sunset: 'Sunset',
    lunarMonth: 'Lunar month',
    downloadIcs: 'Download .ics',
  },
  ne: {
    brand: 'एनमिति २.०',
    navToday: 'आज',
    navMonth: 'महिना',
    navConvert: 'रूपान्तरण',
    navFestivals: 'चाडपर्व',
    navSky: 'आकाश र ज्योतिष',
    navAccuracy: 'शुद्धता',
    inspectProof: 'प्रमाण हेर्नुहोस्',
    todayKicker: 'नेपालमा आज',
    fiveLimbs: 'पञ्चाङ्गका पाँच अङ्ग',
    sunrise: 'सूर्योदय',
    sunset: 'सूर्यास्त',
    lunarMonth: 'चान्द्रमास',
    downloadIcs: '.ics डाउनलोड',
  },
};
