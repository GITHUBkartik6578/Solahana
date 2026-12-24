import { describe, expect, it } from 'vitest';
import { cleanTypedPhone, COUNTRY_CODES, isValidAccountPhone, splitAccountPhone, toAccountPhone } from './phone.js';

describe('toAccountPhone', () => {
  it('keeps Indian numbers as 10 digits', () => {
    expect(toAccountPhone('91', '98765 43210')).toBe('9876543210');
  });

  it('adds the country code and drops a leading 0', () => {
    expect(toAccountPhone('971', '050 123 4567')).toBe('+971501234567');
    expect(toAccountPhone('1', '4155550123')).toBe('+14155550123');
    expect(toAccountPhone('other', '34 612345678')).toBe('+34612345678');
    expect(toAccountPhone('44', '')).toBe('');
  });
});

describe('isValidAccountPhone', () => {
  it('accepts Indian and international numbers', () => {
    for (const phone of ['9876543210', '+91 98765 43210', '+971501234567', '+447911123456', '+6581234567']) {
      expect(isValidAccountPhone(phone)).toBe(true);
    }
  });

  it('rejects short, long, letter and wrong Indian numbers', () => {
    for (const phone of ['', '12345', '1234567890', '+9112345', '+911234567890', '+1234', '+12345678901234567', '+97150abc4567']) {
      expect(isValidAccountPhone(phone)).toBe(false);
    }
  });

  it('lists each country code once', () => {
    const codes = COUNTRY_CODES.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe('cleanTypedPhone', () => {
  it('keeps 10 digits for India and up to 15 elsewhere', () => {
    expect(cleanTypedPhone('91', '+91 98765 43210')).toBe('9876543210');
    expect(cleanTypedPhone('91', '98765432109999')).toBe('9876543210');
    expect(cleanTypedPhone('971', '050-123 4567')).toBe('0501234567');
  });
});

describe('splitAccountPhone', () => {
  it('pre-fills the list and the box from a saved number', () => {
    expect(splitAccountPhone('9876543210')).toEqual({ dial: '91', phone: '9876543210' });
    expect(splitAccountPhone('+971501234567')).toEqual({ dial: '971', phone: '501234567' });
    expect(splitAccountPhone('+34612345678')).toEqual({ dial: 'other', phone: '34612345678' });
    expect(splitAccountPhone(undefined)).toEqual({ dial: '91', phone: '' });
  });
});
