import { validateEnv } from './env.js';

describe('validateEnv', () => {
  const databaseUrl = 'postgresql://user:pass@localhost:5432/db';

  it('applies defaults', () => {
    expect(validateEnv({ DATABASE_URL: databaseUrl })).toEqual({
      PORT: 3001,
      WEB_ORIGIN: 'http://localhost:3000',
      DATABASE_URL: databaseUrl,
    });
  });

  it('parses the port from a string', () => {
    expect(validateEnv({ DATABASE_URL: databaseUrl, PORT: '4000' }).PORT).toBe(
      4000,
    );
  });

  it('requires a database url', () => {
    expect(() => validateEnv({})).toThrow();
  });
});
