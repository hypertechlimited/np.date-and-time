/**
 * Nepali (नेपाली) Devanagari numerals and comprehensive UI localization helpers.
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
    mbnSaait: 'Saait',
    mbnCina: 'Cina',
    mbnAudit: 'Audit',
    inspectProof: 'Inspect Proof',
    installApp: 'Install App',
    addCustomCity: '+ Custom City',
    todayKicker: 'Today in Nepal',
    fiveLimbs: 'Five limbs of Panchang',
    sunrise: 'Local sunrise',
    sunset: 'Local sunset',
    lunarMonth: 'Lunar month',
    downloadIcs: 'Festivals .ics',
    downloadGlobalSaaitIcs: 'Global Saait .ics',
    saaitMapTitle: 'Owned Offline Global Saait Map (Click Any City)',
    saaitAll12Title: 'All 12 Major Saaits',
    saaitMatrixTitle: 'Global Comparison Matrix',
    saveSaaitCard: 'Save Saait Card PNG',
    cinaTitle: 'Nepali Janma Patrika · चिना',
    cinaInputTitle: 'Nepali Cina & Birth Input',
    cinaComputeBtn: 'Compute Cina',
    cinaSaveBtn: 'Save Chart',
    cinaPrintBtn: 'Print Cina / PDF',
    cinaCardBtn: 'Save Cina Card PNG',
    savedLibraryTitle: 'Saved Birth Library (Device)',
    encryptedBackupBtn: 'Encrypted Backup',
    restoreBackupBtn: 'Restore Backup',
    personalBriefingTitle: 'Personal Daily Transit & Tara Bala',
    doshaTitle: 'Classical Dosha & Yoga Screening',
    antardashaTitle: 'Active Vimshottari Mahadasha & Antardasha',
    directMatchTitle: 'Direct Saved-Profile Gun Milan',
    compareProfilesBtn: 'Match Selected Profiles',
    focusAll: 'All Panels',
    focusCina: 'Cina & Library',
    focusPersonal: 'Personal & Match',
    focusSky: 'Sky & Eclipses',
  },
  ne: {
    brand: 'एनमिति २.०',
    navToday: 'आज',
    navMonth: 'महिना',
    navConvert: 'रूपान्तरण',
    navFestivals: 'चाडपर्व र साइत',
    navSky: 'आकाश र चिना',
    navAccuracy: 'शुद्धता',
    mbnSaait: 'साइत',
    mbnCina: 'चिना',
    mbnAudit: 'प्रमाण',
    inspectProof: 'प्रमाण हेर्नुहोस्',
    installApp: 'एप राख्नुहोस्',
    addCustomCity: '+ स्थान थप्नुहोस्',
    todayKicker: 'नेपालमा आज',
    fiveLimbs: 'पञ्चाङ्गका पाँच अङ्ग',
    sunrise: 'स्थानीय सूर्योदय',
    sunset: 'स्थानीय सूर्यास्त',
    lunarMonth: 'चान्द्रमास',
    downloadIcs: 'चाडपर्व .ics',
    downloadGlobalSaaitIcs: 'विश्व साइत .ics',
    saaitMapTitle: 'अफलाइन विश्व साइत नक्सा (शहर छान्नुहोस्)',
    saaitAll12Title: '१२ प्रमुख पर्वका साइत',
    saaitMatrixTitle: 'विश्वव्यापी तुलना तालिका',
    saveSaaitCard: 'साइत कार्ड (PNG)',
    cinaTitle: 'नेपाली जन्म पत्रिका · चिना',
    cinaInputTitle: 'चिना र जन्म विवरण',
    cinaComputeBtn: 'चिना बनाउनुहोस्',
    cinaSaveBtn: 'सुरक्षित गर्नुहोस्',
    cinaPrintBtn: 'प्रिन्ट / PDF',
    cinaCardBtn: 'चिना कार्ड (PNG)',
    savedLibraryTitle: 'सुरक्षित चिना संग्रह (यही उपकरणमा)',
    encryptedBackupBtn: 'गुप्तिकृत ब्याकअप',
    restoreBackupBtn: 'ब्याकअप पुन:स्थापना',
    personalBriefingTitle: 'व्यक्तिगत दैनिक गोचर र तारा बल',
    doshaTitle: 'शास्त्रीय दोष र योग विश्लेषण',
    antardashaTitle: 'सक्रिय विंशोत्तरी महादशा र अन्तर्दशा',
    directMatchTitle: 'चिना-चिना गुण मिलान (३६ अङ्क)',
    compareProfilesBtn: 'दुवै चिना मिलाउनुहोस्',
    focusAll: 'सबै खण्ड',
    focusCina: 'चिना र संग्रह',
    focusPersonal: 'दैनिक र मिलान',
    focusSky: 'ग्रह र ग्रहण',
  },
};
