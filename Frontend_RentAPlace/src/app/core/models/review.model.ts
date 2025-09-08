
export interface ReviewDto {
  id: number;
  propertyId: number;
  rating: number;
  comment?: string | null;
  // allow either userName or user.fullName coming from API
  userName?: string | null;
  user?: { fullName?: string | null };
  createdAt?: string;
}
