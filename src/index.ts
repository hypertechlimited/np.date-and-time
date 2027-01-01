/**
 * nMiti Core — Nepal-accurate Bikram Sambat calendar and panchang engine.
 *
 * @packageDocumentation
 */

export const VERSION = '0.1.0';
export const CALENDAR_RULE = 'Surya-Nepal-1.0';
export const DATA_VERSION = '2082-83-official';

export type { DateParts, NepaliDate, GregorianDate, SourcedValue } from './types';
export {
  bsToAd,
  adToBs,
  isValidBsDate,
  isValidAdDate,
  GOLDEN_ANCHORS,
} from './conversion';
export type { BSYearEntry } from './conversion';
