/**
 * Mobile numbers for accounts. Indian numbers are stored as 10 plain digits (as everywhere else on the site); numbers
 * from other countries are stored with their country code, for example +971501234567. The browser and the server both
 * use these functions.
 */
import { isValidMobile, normalizePhone } from './financialHealthCheck.js';

/** `code` is the dial code without "+". "other" lets the person type the whole number with its code. */
export const COUNTRY_CODES = [
  { code: '91', name: 'India' },
  { code: '971', name: 'United Arab Emirates' },
  { code: '1', name: 'USA / Canada' },
  { code: '44', name: 'United Kingdom' },
  { code: '65', name: 'Singapore' },
  { code: '966', name: 'Saudi Arabia' },
  { code: '974', name: 'Qatar' },
  { code: '965', name: 'Kuwait' },
  { code: '968', name: 'Oman' },
  { code: '973', name: 'Bahrain' },
  { code: '61', name: 'Australia' },
  { code: '64', name: 'New Zealand' },
  { code: '852', name: 'Hong Kong' },
  { code: '60', name: 'Malaysia' },
  { code: '49', name: 'Germany' },
  { code: '31', name: 'Netherlands' },
  { code: '353', name: 'Ireland' },
  { code: '41', name: 'Switzerland' },
  { code: '33', name: 'France' },
  { code: '81', name: 'Japan' },
  { code: '27', name: 'South Africa' },
  { code: '254', name: 'Kenya' },
  { code: '230', name: 'Mauritius' },
  { code: '977', name: 'Nepal' },
];

/** Joins the chosen country code and the typed digits into the value that is checked and saved. */
export const toAccountPhone = (code, typed) => {
  const digits = String(typed ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (code === '91') return normalizePhone(digits);
  if (code === 'other') return `+${digits}`;
  // Many countries write a leading 0 that is dropped after the country code.
  return `+${code}${digits.replace(/^0+/, '')}`;
};

/** An Indian mobile, or "+" with another country's code and 8 to 15 digits in all. */
export const isValidAccountPhone = (value) => {
  const phone = normalizePhone(value);
  return phone.startsWith('+') ? /^\+(?!91)[1-9]\d{7,14}$/.test(phone) : isValidMobile(phone);
};

/** What the number box should hold after the person types or pastes into it. */
export const cleanTypedPhone = (code, raw) => {
  const india = code === '91';
  return (india ? normalizePhone(raw) : String(raw ?? '')).replace(/\D/g, '').slice(0, india ? 10 : 15);
};

/** Splits a saved number back into the country list and the number box, to pre-fill a form. */
export const splitAccountPhone = (value) => {
  const phone = normalizePhone(value);
  if (!isValidAccountPhone(phone)) return { dial: '91', phone: '' };
  if (!phone.startsWith('+')) return { dial: '91', phone };
  const digits = phone.slice(1);
  // Longest code first, so that 971 is not read as some shorter code.
  const match = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => digits.startsWith(c.code));
  return match ? { dial: match.code, phone: digits.slice(match.code.length) } : { dial: 'other', phone: digits };
};

export const phoneErrorMessage = (code) =>
  code === '91' ? 'Please enter a valid 10-digit mobile number.' : 'Please enter a valid mobile number.';
