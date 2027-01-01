/**
 * Nepal Government Public Holidays (Rajpatra / Ministry of Home Affairs) schema
 * and secondary-reference pack for BS 2082 & BS 2083.
 *
 * IMPORTANT: Every row is strictly labeled `tier: 'secondary-reference'` until
 * primary scanned Nepal Rajpatra PDFs from moha.gov.np are transcribed and
 * verified. This layer is deliberately kept separate from astronomical tithi
 * calculations so civic law and religious computation are never conflated.
 *
 * @module data/rajpatra-holidays
 */

import type { RajpatraHoliday } from '../types';

export const RAJPATRA_HOLIDAYS: readonly RajpatraHoliday[] = [
  // ── BS 2082 (2025–2026 AD) ──
  { id: '2082-new-year', bsYear: 2082, bs: { year: 2082, month: 1, day: 1 }, ad: { year: 2025, month: 4, day: 14 }, name: 'Nepali New Year 2082', nameNe: 'नयाँ वर्ष २०८२', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-labour-day', bsYear: 2082, bs: { year: 2082, month: 1, day: 18 }, ad: { year: 2025, month: 5, day: 1 }, name: 'International Labour Day', nameNe: 'अन्तर्राष्ट्रिय श्रमिक दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-republic-day', bsYear: 2082, bs: { year: 2082, month: 2, day: 15 }, ad: { year: 2025, month: 5, day: 29 }, name: 'Republic Day', nameNe: 'गणतन्त्र दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-constitution-day', bsYear: 2082, bs: { year: 2082, month: 6, day: 3 }, ad: { year: 2025, month: 9, day: 19 }, name: 'Constitution Day', nameNe: 'संविधान दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-christmas', bsYear: 2082, bs: { year: 2082, month: 9, day: 10 }, ad: { year: 2025, month: 12, day: 25 }, name: 'Christmas Day', nameNe: 'क्रिसमस डे', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-prithvi-jayanti', bsYear: 2082, bs: { year: 2082, month: 9, day: 27 }, ad: { year: 2026, month: 1, day: 11 }, name: 'Prithvi Jayanti / National Unity Day', nameNe: 'पृथ्वी जयन्ती तथा राष्ट्रिय एकता दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-maghe-sankranti', bsYear: 2082, bs: { year: 2082, month: 10, day: 1 }, ad: { year: 2026, month: 1, day: 15 }, name: 'Maghe Sankranti / Maghi', nameNe: 'माघे संक्रान्ति / माघी', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-martyrs-day', bsYear: 2082, bs: { year: 2082, month: 10, day: 16 }, ad: { year: 2026, month: 1, day: 30 }, name: 'Martyrs Day', nameNe: 'शहीद दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-democracy-day', bsYear: 2082, bs: { year: 2082, month: 11, day: 7 }, ad: { year: 2026, month: 2, day: 19 }, name: 'National Democracy Day', nameNe: 'राष्ट्रिय प्रजातन्त्र दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-womens-day', bsYear: 2082, bs: { year: 2082, month: 11, day: 24 }, ad: { year: 2026, month: 3, day: 8 }, name: "International Women's Day", nameNe: 'अन्तर्राष्ट्रिय महिला दिवस', category: 'national', gazetteSource: 'MoHA Nepal Rajpatra summary (secondary web check)', tier: 'secondary-reference' },
  { id: '2082-dashain-block', bsYear: 2082, name: 'Dashain Holiday Block (Fulpati–Dwadashi)', nameNe: 'दशैं बिदा (फूलपाती–द्वादशी)', category: 'festival-block', gazetteSource: 'MoHA Nepal Rajpatra (exact dates follow NPNS lunar calendar)', tier: 'secondary-reference', note: 'Verify exact block dates against official MoHA PDF.' },
  { id: '2082-tihar-block', bsYear: 2082, name: 'Tihar Holiday Block (Laxmi Puja–Bhai Tika)', nameNe: 'तिहार बिदा (लक्ष्मीपूजा–भाइटीका)', category: 'festival-block', gazetteSource: 'MoHA Nepal Rajpatra (exact dates follow NPNS lunar calendar)', tier: 'secondary-reference', note: 'Verify exact block dates against official MoHA PDF.' },

  // ── BS 2083 (2026–2027 AD; Rajpatra published Falgun 18, 2082 / Mar 2, 2026) ──
  { id: '2083-new-year', bsYear: 2083, bs: { year: 2083, month: 1, day: 1 }, ad: { year: 2026, month: 4, day: 14 }, name: 'Nepali New Year 2083', nameNe: 'नयाँ वर्ष २०८३', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-labour-day', bsYear: 2083, bs: { year: 2083, month: 1, day: 18 }, ad: { year: 2026, month: 5, day: 1 }, name: 'International Labour Day', nameNe: 'अन्तर्राष्ट्रिय श्रमिक दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-republic-day', bsYear: 2083, bs: { year: 2083, month: 2, day: 15 }, ad: { year: 2026, month: 5, day: 29 }, name: 'Republic Day', nameNe: 'गणतन्त्र दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-constitution-day', bsYear: 2083, bs: { year: 2083, month: 6, day: 3 }, ad: { year: 2026, month: 9, day: 19 }, name: 'Constitution Day', nameNe: 'संविधान दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-teej', bsYear: 2083, name: 'Haritalika Teej (Women only)', nameNe: 'हरितालिका तीज (महिला मात्र)', category: 'women-only', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference', note: 'Bhadra Shukla Tritiya; computed by festival engine.' },
  { id: '2083-christmas', bsYear: 2083, bs: { year: 2083, month: 9, day: 10 }, ad: { year: 2026, month: 12, day: 25 }, name: 'Christmas Day', nameNe: 'क्रिसमस डे', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-prithvi-jayanti', bsYear: 2083, bs: { year: 2083, month: 9, day: 27 }, ad: { year: 2027, month: 1, day: 11 }, name: 'Prithvi Jayanti / National Unity Day', nameNe: 'पृथ्वी जयन्ती तथा राष्ट्रिय एकता दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-maghe-sankranti', bsYear: 2083, bs: { year: 2083, month: 10, day: 1 }, ad: { year: 2027, month: 1, day: 15 }, name: 'Maghe Sankranti / Maghi', nameNe: 'माघे संक्रान्ति / माघी', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-martyrs-day', bsYear: 2083, bs: { year: 2083, month: 10, day: 16 }, ad: { year: 2027, month: 1, day: 30 }, name: 'Martyrs Day', nameNe: 'शहीद दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-democracy-day', bsYear: 2083, bs: { year: 2083, month: 11, day: 7 }, ad: { year: 2027, month: 2, day: 19 }, name: 'National Democracy Day', nameNe: 'राष्ट्रिय प्रजातन्त्र दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-womens-day', bsYear: 2083, bs: { year: 2083, month: 11, day: 24 }, ad: { year: 2027, month: 3, day: 8 }, name: "International Women's Day", nameNe: 'अन्तर्राष्ट्रिय महिला दिवस', category: 'national', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-valley-gaijatra', bsYear: 2083, name: 'Gai Jatra (Kathmandu Valley only)', nameNe: 'गाई जात्रा (काठमाडौं उपत्यका मात्र)', category: 'valley-only', gazetteSource: 'Nepal Rajpatra (Falgun 18, 2082 summary)', tier: 'secondary-reference' },
  { id: '2083-eid', bsYear: 2083, name: 'Eid-ul-Fitr / Eid-ul-Adha (moon sighting)', nameNe: 'इद-उल-फित्र / बकर इद (चन्द्र दर्शन)', category: 'ethnic', gazetteSource: 'Nepal Rajpatra (confirmed by GoN notice ±1 day)', tier: 'secondary-reference', note: 'Use computeHijriDate() for tabular ±1d estimate.' },
];

export function getRajpatraHolidays(bsYear: number): RajpatraHoliday[] {
  return RAJPATRA_HOLIDAYS.filter((h) => h.bsYear === bsYear);
}
