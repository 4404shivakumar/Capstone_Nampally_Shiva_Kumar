import { Injectable } from '@angular/core';
import { api } from './api';
import { ReviewDto } from './models/review.model';

export interface ReviewCreateDto { propertyId: number; rating: number; comment?: string | null; }

@Injectable({ providedIn: 'root' })
export class ReviewService {
  forProperty(propertyId: number){ return api.get<ReviewDto[]>(`/Reviews/property/${propertyId}`); }
  add(input: ReviewCreateDto){ return api.post<void>('/Reviews', input); }
}
