import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';

import { PropertyService } from '../../core/property.service';
import { ReviewService } from '../../core/review.service';
import { ReservationService } from '../../core/reservation.service';
import { AuthService } from '../../core/auth.service';

import { PropertyDto } from '../../core/models/property.model';
import { ReviewDto } from '../../core/models/review.model';

@Component({
  standalone: true,
  selector: 'app-property-detail',
  imports: [CommonModule, FormsModule], // <-- template-driven
  templateUrl: './property-detail.component.html',
  styleUrls: ['./property-detail.component.scss']
})
export class PropertyDetailComponent implements OnInit {
  p?: PropertyDto;
  images: string[] = [];
  heroIndex = 0;

  reviews: ReviewDto[] = [];
  bookedId?: number;

  err = '';
  loading = false;

  placeholder = 'assets/default.png';

  constructor(
    private route: ActivatedRoute,
    private props: PropertyService,
    private revs: ReviewService,
    private res: ReservationService,
    public  auth: AuthService
  ) {}

  get isRenter(): boolean { return this.auth.role() === 'Renter'; }

  async ngOnInit(): Promise<void> {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;

    try {
      // Property
      this.p = (await this.props.get(id)).data;

      // Images (absolute URLs from backend helper)
      const { data: abs } = await this.props.imagesAbs(id, { bustCache: true });
      this.images = abs || [];

      // Reviews
      this.reviews = (await this.revs.forProperty(id)).data || [];
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to load property.';
    }
  }

  // Normalize to "YYYY-MM-DD"
  private toDateOnly(v: unknown): string {
    if (!v) return '';
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const s = String(v);
    return s.length >= 10 ? s.slice(0, 10) : s;
  }

  // ---------------- Booking (template-driven) ----------------
  async bookProperty(form: NgForm): Promise<void> {
    if (!this.p) return;

    this.err = '';
    this.loading = true;

    // validate template-driven form
    form.control.markAllAsTouched();
    if (form.invalid) { this.loading = false; return; }

    const { checkIn, checkOut, guests } = form.value || {};
    const inDate  = this.toDateOnly(checkIn);
    const outDate = this.toDateOnly(checkOut);

    if (!inDate || !outDate || new Date(inDate) >= new Date(outDate)) {
      this.err = 'Check-out must be after check-in.';
      this.loading = false;
      return;
    }

    try {
     
      const { data } = await this.res.create({
        propertyId: this.p.id,
        checkIn: inDate,
        checkOut: outDate,
        guests: Number(guests) || 1
      });
      this.bookedId = (data as any)?.id ?? data;
      form.resetForm({ checkIn: '', checkOut: '', guests: 1 });
    } catch (e: any) {
      this.err = (e?.response?.status === 409)
        ? (e.response.data || 'Property is not available for the selected dates.')
        : (e?.response?.data || 'Failed to create reservation.');
    } finally {
      this.loading = false;
    }
  }

  // ---------------- Reviews (template-driven) ----------------
  async addReview(form: NgForm): Promise<void> {
    if (!this.p) return;

    form.control.markAllAsTouched();
    if (form.invalid) return;

    const { rating, comment } = form.value || {};
    try {
      await this.revs.add({
        propertyId: this.p.id,
        rating: Number(rating),
        comment: comment || undefined
      });
      this.reviews = (await this.revs.forProperty(this.p.id)).data || [];
      form.resetForm({ rating: 5, comment: '' });
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to add review.';
    }
  }

  onImgErr(ev: Event) {
    const el = ev.target as HTMLImageElement;
    if (el && !el.src.endsWith(this.placeholder)) el.src = this.placeholder;
  }
}
