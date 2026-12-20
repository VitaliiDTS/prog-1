export interface ReviewDto {
  id: string;
  orderId: string;
  restaurantId: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface OrderReviewDto {
  review: ReviewDto | null;
}

export interface RestaurantReviewsDto {
  restaurantId: string;
  average: number;
  count: number;
  reviews: ReviewDto[];
}
