/**
 * Shared types for nMiti Core.
 */

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface SourcedValue<T> {
  value: T;
  status: 'official' | 'computed' | 'projected';
  profile: 'Surya-Nepal' | 'Modern-Drik';
  rule: string;
  source: string;
  confidence: number;
}

export interface NepaliDate extends DateParts {
  toAD(): DateParts;
  toString(): string;
}

export interface GregorianDate extends DateParts {
  toBS(): NepaliDate;
}
