import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { PropertyService } from '../../core/property.service';
import { ReviewService } from '../../core/review.service';
import { ReservationService } from '../../core/reservation.service';
import { AuthService } from '../../core/auth.service';

import { PropertyDto } from '../../core/models/property.model';
import { ReviewDto } from '../../core/models/review.model';
import { ReservationDto } from '../../core/models/reservation.model';
import { api } from '../../core/api';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  selector: 'app-owner-dashboard',
  imports: [CommonModule, RouterModule, FormsModule],
  styleUrls: ['./owner-dashboard.component.scss'],
  templateUrl: './owner-dashboard.component.html'
})

export class OwnerDashboardComponent implements OnInit {
  myProps: PropertyDto[] = [];
  avgRating: Record<number, number> = {};

  // Lists + quick view state
  imagesByProp: Record<number, string[]> = {};
  loadingImages: Record<number, boolean> = {};
  err = '';

  active?: PropertyDto;
  images: string[] = [];
  reviews: ReviewDto[] = [];
  heroIndex = 0;
  activeFeatureChips: string[] = [];

  pendingCount = 0;

  // trackBy helpers
  trackById = (_: number, p: { id: number }) => p.id;
  trackBySrc = (_: number, src: string) => src;
  trackByChip = (_: number, chip: string) => chip;

  constructor(
    private props: PropertyService,
    private revs: ReviewService,
    private auth: AuthService,
    private reservations: ReservationService
  ) {}

  @HostListener('document:keydown.escape')
  onEsc() { if (this.active) this.close(); }

  async ngOnInit(): Promise<void> {
    const all = (await this.props.list()).data ?? [];
    const me = this.auth.userId?.();
    this.myProps = Number.isFinite(me) ? all.filter(p => p.ownerId === me) : all;

    // Prefetch average rating
    for (const p of this.myProps) {
      try {
        const rs = (await this.revs.forProperty(p.id)).data || [];
        if (rs.length) {
          this.avgRating[p.id] = rs.reduce((s, x) => s + (x.rating || 0), 0) / rs.length;
        }
      } catch { /* ignore */ }
    }

    // Pending reservations for this owner
    try {
      const mine = (await this.reservations.me()).data || [];
      this.pendingCount = mine.filter(r => r.status === 'Pending').length;
    } catch { /* ignore */ }
  }

  async openProperty(p: PropertyDto): Promise<void> {
    this.active = p;
    this.heroIndex = 0;
    this.images = [];
    this.reviews = [];

    this.activeFeatureChips = (p.features ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    // Load images (absolute URLs)
    try {
      const { data } = await this.props.imagesAbs(p.id);
      this.images = data || [];
      this.imagesByProp[p.id] = data || [];
    } catch { /* ignore */ }

    // Load recent reviews
    try {
      this.reviews = (await this.revs.forProperty(p.id)).data || [];
    } catch { /* ignore */ }
  }

  async refreshImages(propId: number, bustCache = false) {
    try {
      this.loadingImages[propId] = true;
      const { data } = await this.props.imagesAbs(propId, { bustCache });
      const urls = data || [];

      this.imagesByProp[propId] = urls;

      // Keep quick view in sync if the active sheet is for this property
      if (this.active?.id === propId) {
        this.images = urls;
        // Clamp heroIndex in case the current hero was deleted
        if (this.heroIndex >= this.images.length) this.heroIndex = Math.max(0, this.images.length - 1);
      }
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to load images';
    } finally {
      this.loadingImages[propId] = false;
    }
  }

  async deleteImage(propId: number, imgUrl: string) {
    if (!confirm('Delete this image?')) return;

    // Optimistic UI: remove from both quick view and cache map
    const pull = (arr: string[]) => arr.filter(u => u !== imgUrl);
    if (this.active?.id === propId) this.images = pull(this.images);
    this.imagesByProp[propId] = pull(this.imagesByProp[propId] || []);

    try {
      await this.props.deleteImageByUrl(propId, imgUrl);
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to delete image';
    } finally {
      await this.refreshImages(propId, true);
    }
  }

  close(): void {
    this.active = undefined;
    this.images = [];
    this.reviews = [];
    this.activeFeatureChips = [];
    this.heroIndex = 0;
  }
}

