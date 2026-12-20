export interface LoyaltyStatus {
  points: number;
  regular: boolean;
  plus: boolean;
}

export const NO_LOYALTY: LoyaltyStatus = {
  points: 0,
  regular: false,
  plus: false,
};
