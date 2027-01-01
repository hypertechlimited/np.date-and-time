/**
 * Ergonomic immutable NepaliDate class wrapper implementing DateParts & NepaliDate,
 * plus Devanagari numeral conversion, arithmetic, and Panchang access.
 *
 * @module nepali-date
 */

import { addAdDays } from './astronomy';
import { adToBs, BS_MONTH_NAMES, BS_MONTH_NAMES_NE, bsToAd } from './conversion';
import { toDevanagariDigits } from './i18n';
import { getDayPanchang } from './panchang';
import type { CalendarProfile, DateParts, DayPanchang, NepaliDate as NepaliDateShape } from './types';

export class NepaliDate implements NepaliDateShape {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly profile: CalendarProfile;

  constructor(year: number, month: number, day: number, profile: CalendarProfile = 'Surya-Nepal') {
    // Validate via conversion immediately
    bsToAd({ year, month, day }, profile);
    this.year = year;
    this.month = month;
    this.day = day;
    this.profile = profile;
  }

  static fromAD(ad: DateParts, profile: CalendarProfile = 'Surya-Nepal'): NepaliDate {
    const bs = adToBs(ad, profile);
    return new NepaliDate(bs.year, bs.month, bs.day, profile);
  }

  static today(profile: CalendarProfile = 'Surya-Nepal'): NepaliDate {
    const nowNptMs = Date.now() + 5.75 * 3600 * 1000;
    const d = new Date(nowNptMs);
    return NepaliDate.fromAD(
      { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() },
      profile
    );
  }

  toAD(): DateParts {
    return bsToAd({ year: this.year, month: this.month, day: this.day }, this.profile);
  }

  addDays(days: number): NepaliDate {
    return NepaliDate.fromAD(addAdDays(this.toAD(), days), this.profile);
  }

  panchang(): DayPanchang {
    return getDayPanchang(this.toAD(), this.profile);
  }

  toString(): string {
    return `${this.year}-${String(this.month).padStart(2, '0')}-${String(this.day).padStart(2, '0')}`;
  }

  formatLong(): string {
    return `${BS_MONTH_NAMES[this.month - 1]} ${this.day}, ${this.year} BS`;
  }

  formatDevanagari(): string {
    return `${toDevanagariDigits(this.year)} ${BS_MONTH_NAMES_NE[this.month - 1]} ${toDevanagariDigits(this.day)}`;
  }
}
