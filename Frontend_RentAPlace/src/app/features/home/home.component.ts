import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { PropertyService } from '../../core/property.service';
import { ReviewService } from '../../core/review.service';
import { PropertyDto } from '../../core/models/property.model';
import { ReviewDto } from '../../core/models/review.model';
import { AuthService } from '../../core/auth.service';
import { ImageUploadComponent } from '../../properties/image-upload/image-upload.component';
@Component({
  standalone: true,
  selector: 'app-home',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  /** full list from API (kept intact) */
  private baseItems: PropertyDto[] = [];
  /** filtered/sorted view */
  items: PropertyDto[] = [];

  rating: Record<number, number> = {};
  err = '';


  searchF: FormGroup;

  constructor(
    private fb: FormBuilder,
    private props: PropertyService,
    private revs: ReviewService,
    public  auth: AuthService
  ) {
    this.searchF = this.fb.group({
      location: [''],
      type: [''],
      sortBy: ['relevance']
    });
  }

  async ngOnInit() {
    await this.load();
  }

  private async load() {
    this.err = '';
    try {
      const all = (await this.props.list()).data;
      this.baseItems = all;
      this.items = [...this.baseItems];


      for (const p of this.baseItems) {
        try {
          const r: ReviewDto[] = (await this.revs.forProperty(p.id)).data;
          if (r.length) {
            this.rating[p.id] = r.reduce((s, x) => s + (x.rating || 0), 0) / r.length;
          }
        } catch { /* ignore rating fetch errors per property */ }
      }
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to load properties.';
    }
  }

  applyFilter() {
    const { location, type, sortBy } = this.searchF.getRawValue();

    let arr = [...this.baseItems];
    if (location) {
      const q = String(location).toLowerCase();
      arr = arr.filter(x => x.location?.toLowerCase().includes(q));
    }
    if (type) {
      arr = arr.filter(x => x.type === type);
    }

    switch (sortBy) {
      case 'topRated':
        arr.sort((a, b) => (this.rating[b.id] || 0) - (this.rating[a.id] || 0));
        break;
      case 'priceLow':
        arr.sort((a, b) => (a.pricePerNight || 0) - (b.pricePerNight || 0));
        break;
      case 'priceHigh':
        arr.sort((a, b) => (b.pricePerNight || 0) - (a.pricePerNight || 0));
        break;
      default:
        // relevance = no-op
        break;
    }

    this.items = arr;

  }

  clearFilters(): void {
  // reset to your defaults
  this.searchF.reset({ location: '', type: '', sortBy: 'relevance' });
  this.applyFilter();
}

}
