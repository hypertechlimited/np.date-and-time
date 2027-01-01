import { describe, it, expect } from 'vitest';
import { bsDate, adDate, VERSION, CALENDAR_RULE } from './index';

describe('nMiti Core', () => {
  it('should export version', () => {
    expect(VERSION).toBe('0.1.0');
  });

  it('should export calendar rule', () => {
    expect(CALENDAR_RULE).toBe('Surya-Nepal-1.0');
  });

  describe('bsDate', () => {
    it('should create a valid BS date', () => {
      const date = bsDate(2082, 1, 1);
      expect(date.year).toBe(2082);
      expect(date.month).toBe(1);
      expect(date.day).toBe(1);
      expect(date.toString()).toBe('2082/01/01');
    });

    it('should throw for year out of range', () => {
      expect(() => bsDate(1900, 1, 1)).toThrow(RangeError);
      expect(() => bsDate(2200, 1, 1)).toThrow(RangeError);
    });

    it('should throw for month out of range', () => {
      expect(() => bsDate(2082, 0, 1)).toThrow(RangeError);
      expect(() => bsDate(2082, 13, 1)).toThrow(RangeError);
    });

    it('should throw for day out of range', () => {
      expect(() => bsDate(2082, 1, 0)).toThrow(RangeError);
      expect(() => bsDate(2082, 1, 33)).toThrow(RangeError);
    });
  });

  describe('adDate', () => {
    it('should create a valid AD date', () => {
      const date = adDate(2025, 4, 14);
      expect(date.year).toBe(2025);
      expect(date.month).toBe(4);
      expect(date.day).toBe(14);
    });
  });
});
