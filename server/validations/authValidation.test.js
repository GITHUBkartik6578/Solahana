import { describe, expect, it } from 'vitest';
import { registerSchema } from './authValidation.js';

const account = { name: 'Test Person', email: 'test@example.com', password: 'long-enough-1' };

describe('registerSchema mobile number', () => {
  it('is required', () => {
    expect(registerSchema.safeParse(account).success).toBe(false);
    expect(registerSchema.safeParse({ ...account, phone: '' }).success).toBe(false);
  });

  it('rejects numbers that are not valid', () => {
    for (const phone of ['12345', '1234567890', '98765432101', 'abcdefghij']) {
      expect(registerSchema.safeParse({ ...account, phone }).success).toBe(false);
    }
  });

  it('accepts another country with its code', () => {
    expect(registerSchema.parse({ ...account, phone: '+971 50 123 4567' }).phone).toBe('+971501234567');
  });

  it('stores the plain 10 digits', () => {
    for (const phone of ['9876543210', '+91 98765 43210', '098765-43210']) {
      expect(registerSchema.parse({ ...account, phone }).phone).toBe('9876543210');
    }
  });
});
