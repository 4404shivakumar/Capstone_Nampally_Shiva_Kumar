
export interface ReservationDto {
  id: number;
  propertyId: number;
  userId: number;
  checkIn: string;   // ISO in backend
  checkOut: string;  // ISO in backend
  status: ReservationStatus;
}

export const RESERVATION_STATUS = ['Pending','Approved','Rejected'] as const;
export type ReservationStatus = typeof RESERVATION_STATUS[number];
