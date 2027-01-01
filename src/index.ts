/**
 * nMiti Core — Nepal-accurate Bikram Sambat calendar and panchang engine.
 *
 * @packageDocumentation
 */

export const VERSION = '0.1.0';
export const CALENDAR_RULE = 'Surya-Nepal-1.0';
export const DATA_VERSION = '2082-83-official';

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface NepaliDate extends DateParts {
  toAD(): DateParts;
  toString(): string;
}

export interface GregorianDate extends DateParts {
  toBS(): NepaliDate;
}

/**
 * Create a Bikram Sambat date.
 * BS range: 1901-01-01 to 2199-12-30
 */
export function bsDate(year: number, month: number, day: number): NepaliDate {
  if (year < 1901 || year > 2199) {
    throw new RangeError(`BS year ${year} out of range (1901-2199)`);
  }
  if (month < 1 || month > 12) {
    throw new RangeError(`BS month ${month} out of range (1-12)`);
  }
  if (day < 1 || day > 32) {
    throw new RangeError(`BS day ${day} out of range (1-32)`);
  }
  return {
    year,
    month,
    day,
    toAD() {
      // TODO: Implement BS → AD conversion using official lookup tables
      throw new Error('Not implemented — M0 Proof phase');
    },
    toString() {
      return `${this.year}/${String(this.month).padStart(2, '0')}/${String(this.day).padStart(2, '0')}`;
    },
  };
}

/**
 * Create a Gregorian date.
 */
export function adDate(year: number, month: number, day: number): GregorianDate {
  return {
    year,
    month,
    day,
    toBS() {
      // TODO: Implement AD → BS conversion using official lookup tables
      throw new Error('Not implemented — M0 Proof phase');
    },
  };
}
