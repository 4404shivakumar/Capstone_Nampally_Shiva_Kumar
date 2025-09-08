import { Injectable } from '@angular/core';
import { api } from './api';
import { ReservationDto } from './models/reservation.model';

export interface ReservationCreateDto {
  propertyId: number;
  checkIn: string;   // YYYY-MM-DD (date-only; server treats checkOut as exclusive)
  checkOut: string;  // YYYY-MM-DD
  guests: number;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  /** POST /api/Reservations */
  create(dto: ReservationCreateDto) {
    // backend may return { id } or a plain id
    return api.post<number | { id: number }>('/Reservations', dto);
  }

  /** GET /api/Reservations/me */
  me() {
    return api.get<ReservationDto[]>('/Reservations/me');
  }

  /** Back-compat alias */
  mine() { return this.me(); }

  /** GET /api/Reservations/{id} */
  get(id: number) {
    return api.get<ReservationDto>(`/Reservations/${id}`);
  }

  /** PUT /api/Reservations/{id}/confirm?approve=true|false */
  confirm(id: number, approve: boolean) {
    return api.put<void>(`/Reservations/${id}/confirm`, null, { params: { approve } });
  }
}
