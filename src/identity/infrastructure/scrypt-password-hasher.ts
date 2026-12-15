import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { PasswordHasher } from '../password-hasher.js';

export interface ScryptCost {
  cost: number;
  blockSize: number;
  parallelization: number;
}

const ALGORITHM = 'scrypt';
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_MEMORY = 128 * 1024 * 1024;

const DEFAULT_COST: ScryptCost = {
  cost: 2 ** 15,
  blockSize: 8,
  parallelization: 1,
};

export class ScryptPasswordHasher extends PasswordHasher {
  constructor(private readonly settings: ScryptCost = DEFAULT_COST) {
    super();
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const key = await deriveKey(password, salt, this.settings);
    const { cost, blockSize, parallelization } = this.settings;
    return [
      ALGORITHM,
      cost,
      blockSize,
      parallelization,
      salt.toString('base64'),
      key.toString('base64'),
    ].join('$');
  }

  async verify(password: string, hash: string): Promise<boolean> {
    const parsed = parse(hash);
    if (parsed === null) {
      return false;
    }
    const key = await deriveKey(password, parsed.salt, parsed.settings);
    return key.length === parsed.key.length && timingSafeEqual(key, parsed.key);
  }
}

interface ParsedHash {
  settings: ScryptCost;
  salt: Buffer;
  key: Buffer;
}

function parse(hash: string): ParsedHash | null {
  const [algorithm, cost, blockSize, parallelization, salt, key, ...rest] =
    hash.split('$');
  const numbers = [cost, blockSize, parallelization].map(Number);
  if (
    algorithm !== ALGORITHM ||
    rest.length > 0 ||
    !salt ||
    !key ||
    !numbers.every((value) => Number.isInteger(value) && value > 0)
  ) {
    return null;
  }
  return {
    settings: {
      cost: numbers[0],
      blockSize: numbers[1],
      parallelization: numbers[2],
    },
    salt: Buffer.from(salt, 'base64'),
    key: Buffer.from(key, 'base64'),
  };
}

function deriveKey(
  password: string,
  salt: Buffer,
  { cost, blockSize, parallelization }: ScryptCost,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      KEY_LENGTH,
      { N: cost, r: blockSize, p: parallelization, maxmem: MAX_MEMORY },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}
