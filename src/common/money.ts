const DECIMAL_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

export class Money {
  static readonly ZERO = new Money(0);

  private constructor(readonly kop: number) {
    if (!Number.isSafeInteger(kop)) {
      throw new RangeError(`Money must be a whole number of kopecks: ${kop}`);
    }
    if (kop < 0) {
      throw new RangeError(`Money cannot be negative: ${kop}`);
    }
  }

  static ofKop(kop: number): Money {
    return new Money(kop);
  }

  static ofUah(uah: number): Money {
    return new Money(Math.round(uah * 100));
  }

  static parse(value: string): Money {
    const match = DECIMAL_PATTERN.exec(value);
    if (!match) {
      throw new RangeError(`Not a money amount: ${value}`);
    }
    const [, uah, kop = '0'] = match;
    return new Money(Number(uah) * 100 + Number(kop.padEnd(2, '0')));
  }

  plus(other: Money): Money {
    return new Money(this.kop + other.kop);
  }

  minus(other: Money): Money {
    return new Money(this.kop - other.kop);
  }

  times(quantity: number): Money {
    return new Money(this.kop * quantity);
  }

  percent(percent: number): Money {
    return new Money(Math.floor((this.kop * percent + 50) / 100));
  }

  equals(other: Money): boolean {
    return this.kop === other.kop;
  }

  toString(): string {
    const uah = Math.trunc(this.kop / 100);
    const kop = String(this.kop % 100).padStart(2, '0');
    return `${uah}.${kop}`;
  }

  toJSON(): string {
    return this.toString();
  }
}
