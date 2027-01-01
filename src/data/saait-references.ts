/**
 * Reference published Saait dataset (Nepal & International Panchanga Nirnayak Samiti)
 * stored strictly as reference data separate from computed Saaits (HYA-665).
 *
 * All entries carry explicit source and tier so computed vs. published values
 * are never conflated.
 *
 * @module data/saait-references
 */

export interface PublishedSaaitRef {
  bsYear: number;
  festivalId: 'vijaya-dashami' | 'bhai-tika' | 'ghatasthapana';
  cityId: string;
  localDateStr: string;
  peakTimeLocal: string;
  facingDirection?: string;
  source: string;
  tier: 'secondary-reference' | 'official';
}

/**
 * Reference published Vijaya Dashami 2083 BS (Oct 2026) & Bhai Tika 2083 BS (Nov 2026)
 * diaspora/Nepal reference timings for verification benchmarking.
 * Marked as secondary-reference until primary Samiti PDF notices are archived.
 */
export const PUBLISHED_SAAIT_REFS: readonly PublishedSaaitRef[] = [
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'kathmandu',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:26',
    facingDirection: 'East (Receiver) / West (Giver)',
    source: 'NPNS 2083 BS diaspora/almanac secondary summary (pending PDF verification)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'new-delhi',
    localDateStr: '2026-10-21',
    peakTimeLocal: '09:11',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'thimphu',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:14',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'doha',
    localDateStr: '2026-10-21',
    peakTimeLocal: '09:41',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'abu-dhabi',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:31',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'tokyo',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:17',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'seoul',
    localDateStr: '2026-10-21',
    peakTimeLocal: '11:13',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'kuala-lumpur',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:47',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'singapore',
    localDateStr: '2026-10-21',
    peakTimeLocal: '10:31',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'sydney',
    localDateStr: '2026-10-21',
    peakTimeLocal: '09:21',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'melbourne',
    localDateStr: '2026-10-21',
    peakTimeLocal: '09:30',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'perth',
    localDateStr: '2026-10-21',
    peakTimeLocal: '08:54',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'paris',
    localDateStr: '2026-10-20',
    peakTimeLocal: '11:31',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'geneva',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:31',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'new-york',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:11',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'washington-dc',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:21',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'dallas',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:27',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'san-francisco',
    localDateStr: '2026-10-20',
    peakTimeLocal: '09:51',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'toronto',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:41',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
  {
    bsYear: 2083,
    festivalId: 'vijaya-dashami',
    cityId: 'vancouver',
    localDateStr: '2026-10-20',
    peakTimeLocal: '10:55',
    source: 'IPNS 2083 BS global summary (secondary reference)',
    tier: 'secondary-reference',
  },
];

export function findPublishedSaaitRef(
  bsYear: number,
  festivalId: PublishedSaaitRef['festivalId'],
  cityId: string
): PublishedSaaitRef | undefined {
  return PUBLISHED_SAAIT_REFS.find(
    (r) => r.bsYear === bsYear && r.festivalId === festivalId && r.cityId === cityId
  );
}
