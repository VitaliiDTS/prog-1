import { ScryptPasswordHasher } from './scrypt-password-hasher.js';

const fastCost = { cost: 1024, blockSize: 8, parallelization: 1 };

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher(fastCost);

  it('verifies the password it hashed', async () => {
    const hash = await hasher.hash('correct horse');

    await expect(hasher.verify('correct horse', hash)).resolves.toBe(true);
  });

  it('rejects a different password', async () => {
    const hash = await hasher.hash('correct horse');

    await expect(hasher.verify('correct horse!', hash)).resolves.toBe(false);
  });

  it('salts every hash', async () => {
    const first = await hasher.hash('same password');
    const second = await hasher.hash('same password');

    expect(first).not.toBe(second);
  });

  it('keeps the cost in the hash so it can be raised later', async () => {
    const hash = await hasher.hash('correct horse');
    const stronger = new ScryptPasswordHasher({ ...fastCost, cost: 2048 });

    expect(hash.startsWith('scrypt$1024$8$1$')).toBe(true);
    await expect(stronger.verify('correct horse', hash)).resolves.toBe(true);
  });

  it.each([
    '',
    'plain-text',
    'bcrypt$1024$8$1$c2FsdA==$a2V5',
    'scrypt$fast$8$1$c2FsdA==$a2V5',
    'scrypt$1024$8$1$$',
    'scrypt$1024$8$1$c2FsdA==$a2V5$extra',
    'scrypt$1024$8$1$c2FsdA==$a2V5',
  ])('rejects the malformed hash %j', async (hash) => {
    await expect(hasher.verify('correct horse', hash)).resolves.toBe(false);
  });
});
