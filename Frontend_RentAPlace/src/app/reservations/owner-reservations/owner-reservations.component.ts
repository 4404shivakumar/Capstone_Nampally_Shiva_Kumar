
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

import { ReservationService } from '../../core/reservation.service';
import { ReservationDto, ReservationStatus } from '../../core/models/reservation.model';

@Component({
  standalone: true,
  selector: 'app-owner-reservations',
  imports: [CommonModule, RouterModule],
  styleUrls: ['./owner-reservations.component.scss'],
  templateUrl: './owner-reservations.component.html'
})
export class OwnerReservationsComponent implements OnInit {
  items: ReservationDto[] = [];
  // Map normalized status -> Bootstrap badge class
private readonly STATUS_CLASS: Record<string, string> = {
  pending:   'text-bg-warning',
  approved:  'text-bg-success',
  confirmed: 'text-bg-success',
  rejected:  'text-bg-danger',
  cancelled: 'text-bg-secondary',
};

statusClass(s: string | null | undefined): string {
  const key = (s ?? '').trim().toLowerCase();
  return this.STATUS_CLASS[key] || 'text-bg-secondary';
}

  constructor(private svc: ReservationService, private router: Router) {}

  trackById = (_: number, r: ReservationDto) => r.id;

  async ngOnInit() { await this.refresh(); }

  async refresh() {
    this.items = (await this.svc.me()).data ?? [];
  }

  async confirm(r: ReservationDto, approve: boolean) {
    await this.svc.confirm(r.id, approve);
    await this.refresh();
  }

  messageRenter(userId: number) {
    this.router.navigate(['/messages'], { queryParams: { to: userId } });
  }

  badgeClass(s: ReservationStatus) {
    return {
      'badge-pending':  s === 'Pending',
      'badge-approved': s === 'Approved',
      'badge-rejected': s === 'Rejected'
    };
  }
}

