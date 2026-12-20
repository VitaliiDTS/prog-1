export abstract class FavoriteRepository {
  abstract findRestaurantIds(userId: string): Promise<string[]>;

  abstract add(userId: string, restaurantId: string): Promise<void>;

  abstract remove(userId: string, restaurantId: string): Promise<void>;
}
