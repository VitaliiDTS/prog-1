export const MIN_RATING = 1;
export const MAX_RATING = 5;
export const MAX_TEXT_LENGTH = 500;

export interface ReviewProps {
  id: string;
  orderId: string;
  customerId: string;
  restaurantId: string;
  rating: number;
  text: string;
  createdAt: Date;
}

export class Review {
  readonly id: string;
  readonly orderId: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly rating: number;
  readonly text: string;
  readonly createdAt: Date;

  constructor(props: ReviewProps) {
    if (
      !Number.isInteger(props.rating) ||
      props.rating < MIN_RATING ||
      props.rating > MAX_RATING
    ) {
      throw new RangeError(
        `A rating must be ${MIN_RATING}..${MAX_RATING}: ${props.rating}`,
      );
    }
    const text = props.text.trim();
    if (text.length > MAX_TEXT_LENGTH) {
      throw new RangeError(
        `A review cannot be longer than ${MAX_TEXT_LENGTH} characters`,
      );
    }
    this.id = props.id;
    this.orderId = props.orderId;
    this.customerId = props.customerId;
    this.restaurantId = props.restaurantId;
    this.rating = props.rating;
    this.text = text;
    this.createdAt = props.createdAt;
  }
}
