export interface MapPointDto {
  label: string;
  lat: number;
  lng: number;
}

export interface DeliveryDto {
  orderId: string;
  status: string;
  restaurant: MapPointDto;
  destination: MapPointDto | null;
  route: [number, number][];
  distanceKm: number;
  courier: { lat: number; lng: number; progress: number } | null;
}
