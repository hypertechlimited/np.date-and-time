/**
 * Secondary-reference benchmark anchors for BS 2082–2084.
 *
 * STRICT HONESTY RULE: None of these entries are primary-source NPNS PDF
 * verified (`status` is always `'secondary-reference'`, never `'official'`).
 * Primary-source PDF verification remains tracked under HYA-649.
 *
 * @module data/secondary-benchmarks
 */

import type { DateParts } from '../types';

export type AnchorSourceType = 'secondary-reference' | 'user-pdf-import' | 'forecast-baseline';

export interface VerificationAnchor {
  id: string;
  label: string;
  bs?: DateParts;
  ad: DateParts;
  /** Expected sunrise tithi (1=Shukla Pratipada .. 15=Purnima, 16=Krishna Pratipada .. 30=Amavasya) */
  tithiIndex1to30?: number;
  tithiName?: string;
  /** Optional expected tithi end time in NPT ("HH:MM", 24-hour) */
  tithiEndNpt?: string;
  /** Optional expected sunrise nakshatra name */
  nakshatraName?: string;
  sourceType: AnchorSourceType;
  source: string;
  notes?: string;
}

export const SECONDARY_REFERENCE_BENCHMARKS: readonly VerificationAnchor[] = [
  {
    id: 'ref-2082-baisakh-1',
    label: 'Nepali New Year 2082 (Baisakh 1)',
    bs: { year: 2082, month: 1, day: 1 },
    ad: { year: 2025, month: 4, day: 14 },
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (nepcalendar.com / hamropatro.com); pending NPNS PDF',
  },
  {
    id: 'ref-2082-ghatasthapana',
    label: 'Ghatasthapana 2082',
    bs: { year: 2082, month: 6, day: 6 },
    ad: { year: 2025, month: 9, day: 22 },
    tithiIndex1to30: 1,
    tithiName: 'Shukla Pratipada',
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (nepalvue.com); pending NPNS PDF',
  },
  {
    id: 'ref-2082-vijaya-dashami',
    label: 'Vijaya Dashami 2082',
    bs: { year: 2082, month: 6, day: 16 },
    ad: { year: 2025, month: 10, day: 2 },
    tithiIndex1to30: 10,
    tithiName: 'Shukla Dashami',
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (nepalvue.com / trisambat.com); pending NPNS PDF',
  },
  {
    id: 'ref-2082-chaitra-30',
    label: 'End of BS 2082 (Chaitra 30)',
    bs: { year: 2082, month: 12, day: 30 },
    ad: { year: 2026, month: 4, day: 13 },
    sourceType: 'secondary-reference',
    source: 'Published secondary calendar alignment (BS 2082 -> 2083); pending NPNS PDF',
  },
  {
    id: 'ref-2083-baisakh-1',
    label: 'Nepali New Year 2083 (Baisakh 1)',
    bs: { year: 2083, month: 1, day: 1 },
    ad: { year: 2026, month: 4, day: 14 },
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars; pending NPNS 2083 PDF',
  },
  {
    id: 'ref-2083-ghatasthapana',
    label: 'Ghatasthapana 2083',
    bs: { year: 2083, month: 6, day: 25 },
    ad: { year: 2026, month: 10, day: 11 },
    tithiIndex1to30: 1,
    tithiName: 'Shukla Pratipada',
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (nepcalendar / hamropatro / nepalicalendar.online); pending NPNS 2083 PDF',
  },
  {
    id: 'ref-2083-phulpati',
    label: 'Phulpati 2083',
    bs: { year: 2083, month: 6, day: 31 },
    ad: { year: 2026, month: 10, day: 17 },
    tithiIndex1to30: 7,
    tithiName: 'Shukla Saptami',
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (nepcalendar / hamropatro / nepalicalendar.online); pending NPNS 2083 PDF',
  },
  {
    id: 'ref-2083-vijaya-dashami',
    label: 'Vijaya Dashami 2083',
    bs: { year: 2083, month: 7, day: 4 },
    ad: { year: 2026, month: 10, day: 21 },
    tithiIndex1to30: 10,
    tithiName: 'Shukla Dashami',
    sourceType: 'secondary-reference',
    source: 'Published secondary web calendars (trisambat / nepcalendar / nepalicalendar.online); pending NPNS 2083 PDF',
  },
  {
    id: 'ref-2084-baisakh-1',
    label: 'Nepali New Year 2084 (Forecast Baseline)',
    bs: { year: 2084, month: 1, day: 1 },
    ad: { year: 2027, month: 4, day: 14 },
    sourceType: 'forecast-baseline',
    source: 'BS 2084 blind forecast baseline (HYA-661); pending official 2084 patro',
  },
];
