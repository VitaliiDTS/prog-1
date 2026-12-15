import { loginSchema, registerSchema } from './identity.schemas.js';

describe('identity schemas', () => {
  const valid = {
    email: 'ann@example.com',
    password: 'long enough',
    name: 'Ann',
  };

  it('normalizes the email', () => {
    expect(
      registerSchema.parse({ ...valid, email: '  Ann@Example.COM ' }).email,
    ).toBe('ann@example.com');
    expect(
      loginSchema.parse({ email: 'ANN@example.com', password: 'x' }).email,
    ).toBe('ann@example.com');
  });

  it('accepts a phone number with spaces and a plus', () => {
    expect(
      registerSchema.safeParse({ ...valid, phone: '+380 67 123 45 67' })
        .success,
    ).toBe(true);
  });

  it.each([
    ['a broken email', { email: 'ann@' }],
    ['a short password', { password: 'short' }],
    ['an empty name', { name: '   ' }],
    ['letters in the phone', { phone: 'call me' }],
  ])('rejects %s', (_case, override) => {
    expect(registerSchema.safeParse({ ...valid, ...override }).success).toBe(
      false,
    );
  });

  it('requires a password to log in', () => {
    expect(
      loginSchema.safeParse({ email: valid.email, password: '' }).success,
    ).toBe(false);
  });
});
