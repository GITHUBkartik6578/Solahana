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
