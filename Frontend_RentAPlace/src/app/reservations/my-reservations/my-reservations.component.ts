import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReservationService } from '../../core/reservation.service';
import { ReservationDto, ReservationStatus } from '../../core/models/reservation.model';

@Component({
  standalone: true,
  selector: 'app-my-reservations',
  imports: [CommonModule],
  templateUrl: './my-reservations.component.html'
})
export class MyReservationsComponent implements OnInit {
  items: ReservationDto[] = [];
  isStatus(s: string | null | undefined, expected: string) {
  return (s ?? '').trim().toLowerCase() === expected;
}

  constructor(private svc: ReservationService) {}

  trackById = (_: number, r: ReservationDto) => r.id;

  async ngOnInit() {
    this.items = (await this.svc.me()).data ?? [];
  }
}

