export class Notification {
  constructor(
    readonly userId: string,
    readonly orderId: string | null,
    readonly kind: string,
    readonly title: string,
    readonly body: string,
    readonly createdAt: Date,
  ) {
    if (title.trim() === '' || body.trim() === '') {
      throw new RangeError('A notification needs a title and a body');
    }
  }
}
