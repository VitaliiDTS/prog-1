export class Rating {
  readonly average: number;
  readonly count: number;

  constructor(sum: number, count: number) {
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError('A rating count cannot be negative');
    }
    this.count = count;
    this.average = count === 0 ? 0 : Math.round((sum / count) * 10) / 10;
  }

  static readonly NONE = new Rating(0, 0);
}
