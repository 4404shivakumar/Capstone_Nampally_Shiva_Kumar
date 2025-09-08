export interface PropertyDto {
  id: number;
  title: string;
  location: string;
  type: string;               // "apartment" | "house" | "villa"
  description?: string | null;
  features?: string | null;
  pricePerNight: number;
  ownerId?: number;           // <-- used to show “mine”
  averageRating?: number;
}
