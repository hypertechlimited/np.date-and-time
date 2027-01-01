/**
 * Cross-check reference datasets gathered from public research & R17.
 *
 * IMPORTANT: None of these rows are marked 'official' — primary-source NPNS
 * almanac PDF verification is still open under HYA-649. Use strictly for
 * regression checks, diagnostics, and transparent disagreement reporting.
 *
 * @module data/reference-tables
 */

export interface ReferenceMonthTable {
  bsYear: number;
  monthLengths: readonly number[];
  source: string;
  tier: 'frozen-forecast' | 'secondary-reference';
  note?: string;
}

/**
 * Archived secondary reference month lengths for BS 2082–2084.
 * Sources:
 *   - 2082: web cross-check (thenepal.io / digitalpatroapp) & R17
 *   - 2083: web cross-check (katigate / saralpatro)
 *   - 2084 (R17): frozen 30 Dec 2026 forecast in docs/LINEAR_RESOURCES.md
 *   - 2084 (nepali_datetime): library reference documented in R17
 */
export const REFERENCE_MONTH_TABLES: readonly ReferenceMonthTable[] = [
  {
    bsYear: 2082,
    monthLengths: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    source: 'Secondary web cross-check (BS 2082, 365 days; pending NPNS PDF read)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    monthLengths: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    source: 'Secondary web cross-check (BS 2083, 365 days; pending NPNS PDF read)',
    tier: 'secondary-reference',
    note: 'Compare Bhadra/Ashwin boundary between engine and secondary sources',
  },
  {
    bsYear: 2084,
    monthLengths: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
    source: 'R17 Frozen Forecast (30 Dec 2026, docs/LINEAR_RESOURCES.md)',
    tier: 'frozen-forecast',
    note: 'Blind prediction prior to official BS 2084 patro (HYA-661)',
  },
  {
    bsYear: 2084,
    monthLengths: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
    source: 'nepali_datetime library reference (quoted in R17)',
    tier: 'secondary-reference',
    note: 'Differs from R17 starting Ashadh 1 (15 Jun vs 16 Jun 2027)',
  },
];

/**
 * Partial verified opening-quarter reference (Baisakh, Jestha, Ashadh)
 * gathered from public archives for BS 2078–2081.
 */
export const PARTIAL_QUARTER_REFERENCES: readonly {
  bsYear: number;
  firstThreeMonths: readonly [number, number, number];
  source: string;
}[] = [
  { bsYear: 2078, firstThreeMonths: [31, 31, 31], source: 'Public BS calendar archive (2021-22 AD)' },
  { bsYear: 2079, firstThreeMonths: [31, 31, 32], source: 'Public BS calendar archive (2022-23 AD)' },
  { bsYear: 2080, firstThreeMonths: [31, 32, 31], source: 'Public BS calendar archive (2023-24 AD)' },
  {
    bsYear: 2081,
    firstThreeMonths: [31, 32, 31],
    source: 'Cross-checked vs hamropatro/topnepali/nepcalendar (Baisakh 1 = 2024-04-13, Ashadh ends 2024-07-15)',
  },
];
