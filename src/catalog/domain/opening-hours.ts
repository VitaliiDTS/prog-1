export const MINUTES_PER_DAY = 24 * 60;

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class OpeningHours {
  static readonly AROUND_THE_CLOCK = new OpeningHours(0, 0);

  constructor(
    readonly opensAt: number,
    readonly closesAt: number,
  ) {
    for (const minute of [opensAt, closesAt]) {
      if (
        !Number.isInteger(minute) ||
        minute < 0 ||
        minute >= MINUTES_PER_DAY
      ) {
        throw new RangeError(`Minute of the day must be 0..1439: ${minute}`);
      }
    }
  }

  static parse(opensAt: string, closesAt: string): OpeningHours {
    return new OpeningHours(parseTime(opensAt), parseTime(closesAt));
  }

  isOpenAt(minute: number): boolean {
    if (this.opensAt === this.closesAt) {
      return true;
    }
    return this.opensAt < this.closesAt
      ? minute >= this.opensAt && minute < this.closesAt
      : minute >= this.opensAt || minute < this.closesAt;
  }
}

export function parseTime(text: string): number {
  const match = TIME_PATTERN.exec(text);
  if (!match) {
    throw new RangeError(`Expected HH:MM: ${text}`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTime(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, '0');
  const minutes = String(minute % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}
