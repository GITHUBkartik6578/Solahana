import { describe, expect, it } from 'vitest';
import { bookConsultationSchema } from './consultationValidation.js';

const booking = { fullName: 'Test Person', email: 'test@example.com' };
const parse = (phone) => bookConsultationSchema.safeParse({ ...booking, phone });

describe('bookConsultationSchema mobile number', () => {
  it('accepts Indian and international numbers', () => {
    expect(parse('9876543210').data.phone).toBe('9876543210');
    expect(parse('+91 98765 43210').data.phone).toBe('9876543210');
    expect(parse('+6581234567').data.phone).toBe('+6581234567');
  });

  it('rejects missing and invalid numbers', () => {
    for (const phone of [undefined, '', '12345', '1234567890', '+911234567890']) {
      expect(parse(phone).success).toBe(false);
    }
  });
});
