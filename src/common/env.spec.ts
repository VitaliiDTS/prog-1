import { validateEnv } from './env.js';

describe('validateEnv', () => {
  const required = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    JWT_SECRET: 'a'.repeat(32),
  };

  it('applies defaults', () => {
    expect(validateEnv(required)).toEqual({
      ...required,
      PORT: 3001,
      WEB_ORIGIN: 'http://localhost:3000',
      JWT_TTL_SECONDS: 86_400,
      ORDER_AUTO_PROGRESS: true,
      ORDER_MINUTE_SECONDS: 2,
      MONOBANK_TOKEN: '',
      PAYMENT_CHECK_SECONDS: 5,
      OSRM_URL: '',
      NOMINATIM_URL: 'https://nominatim.openstreetmap.org',
      NOMINATIM_USER_AGENT: 'Leleka/0.1 (course project)',
    });
  });

  it('parses numbers from strings', () => {
    const env = validateEnv({
      ...required,
      PORT: '4000',
      JWT_TTL_SECONDS: '600',
    });

    expect(env.PORT).toBe(4000);
    expect(env.JWT_TTL_SECONDS).toBe(600);
  });

  it('reads the auto progress switch as a word', () => {
    expect(
      validateEnv({ ...required, ORDER_AUTO_PROGRESS: 'false' })
        .ORDER_AUTO_PROGRESS,
    ).toBe(false);
  });

  it('requires a database url', () => {
    expect(() => validateEnv({ JWT_SECRET: required.JWT_SECRET })).toThrow();
  });

  it('requires a JWT secret of at least 32 characters', () => {
    expect(() =>
      validateEnv({ DATABASE_URL: required.DATABASE_URL }),
    ).toThrow();
    expect(() =>
      validateEnv({ ...required, JWT_SECRET: 'a'.repeat(31) }),
    ).toThrow();
  });
});
