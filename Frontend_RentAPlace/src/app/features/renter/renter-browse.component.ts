

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';

import { PropertyService } from '../../core/property.service';
import { ReviewService } from '../../core/review.service';
import { MessageService } from '../../core/message.service';
import { AuthService } from '../../core/auth.service';

import { PropertyDto } from '../../core/models/property.model';
import { ReviewDto } from '../../core/models/review.model';
import { FormsModule } from '@angular/forms';

type SortKey = 'relevance' | 'topRated' | 'priceLow' | 'priceHigh';

@Component({
    standalone: true,
    selector: 'app-renter-browse',
    imports: [CommonModule, ReactiveFormsModule, RouterModule, FormsModule],
    templateUrl: './renter-browse.component.html',
    styleUrls: ['./renter-browse.component.scss']
})
export class RenterBrowseComponent implements OnInit {
    loading = true;

    search!: FormGroup;
    properties: PropertyDto[] = [];
    reviews: Record<number, ReviewDto[]> = {};
    avg: Record<number, number> = {};
    topPicks: PropertyDto[] = [];

    revForms: Record<number, FormGroup> = {};
    revOk: Record<number, boolean> = {};
    revErr: Record<number, string> = {};

    constructor(
        private fb: FormBuilder,
        private props: PropertyService,
        private revs: ReviewService,
        private messages: MessageService,
        private auth: AuthService,
        private router: Router
    ) { }

    async ngOnInit() {
        this.search = this.fb.group({
            location: [''],
            type: [''],
            sortBy: ['relevance']
        });
        await this.loadAll();
    }

    trackById = (_: number, p: PropertyDto) => p.id;

    private get sortBy(): SortKey {
        return (this.search.get('sortBy')?.value as SortKey) || 'relevance';
    }

    private buildReviewForm(id: number) {
        if (!this.revForms[id]) {
            this.revForms[id] = this.fb.group({
                rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
                comment: ['']
            });
        }
    }

    private computeAverages() {
        const a: Record<number, number> = {};
        for (const p of this.properties) {
            const rs = this.reviews[p.id] || [];
            if (rs.length) a[p.id] = rs.reduce((s, r) => s + (Number(r.rating) || 0), 0) / rs.length;
        }
        this.avg = a;
    }

    resort() {
        const by = this.sortBy;
        const hasPrice = (x: PropertyDto) => typeof x.pricePerNight === 'number';
        if (by === 'topRated') {
            this.properties = [...this.properties].sort((a, b) => (this.avg[b.id] ?? 0) - (this.avg[a.id] ?? 0));
        } else if (by === 'priceLow') {
            this.properties = [...this.properties].sort((a, b) => (hasPrice(a) ? a.pricePerNight! : 1e15) - (hasPrice(b) ? b.pricePerNight! : 1e15));
        } else if (by === 'priceHigh') {
            this.properties = [...this.properties].sort((a, b) => (hasPrice(b) ? b.pricePerNight! : -1) - (hasPrice(a) ? a.pricePerNight! : -1));
        }
    }

    private computeTopPicks() {
        this.topPicks = [...this.properties]
            .filter(p => this.avg[p.id] !== undefined)
            .sort((a, b) => (this.avg[b.id] ?? 0) - (this.avg[a.id] ?? 0))
            .slice(0, 3);
    }

    private async loadReviewsForVisible() {
        await Promise.all(this.properties.map(async p => {
            try { this.reviews[p.id] = (await this.revs.forProperty(p.id)).data; }
            catch { this.reviews[p.id] = []; }
            this.buildReviewForm(p.id);
        }));
    }

    async loadAll() {
        this.loading = true;
        try {
            const res = await this.props.list();
            this.properties = res.data;
            await this.loadReviewsForVisible();
            this.computeAverages();
            this.resort();
            this.computeTopPicks();
        } finally { this.loading = false; }
    }

    async doSearch() {
        this.loading = true;
        const q = this.search.getRawValue();
        try {
            const res = (!q.location && !q.type)
                ? await this.props.list()
                : await this.props.search({ location: q.location ?? '', type: q.type ?? '' });
            this.properties = res.data;
            await this.loadReviewsForVisible();
            this.computeAverages();
            this.resort();
            this.computeTopPicks();
        } finally { this.loading = false; }
    }

    reset() { this.search.reset({ location: '', type: '', sortBy: 'relevance' }); this.doSearch(); }

    async addReview(propertyId: number) {
        this.revOk[propertyId] = false; this.revErr[propertyId] = '';
        try {
            const v = this.revForms[propertyId].getRawValue();
            await this.revs.add({ propertyId, rating: Number(v.rating), comment: v.comment || undefined });
            this.reviews[propertyId] = (await this.revs.forProperty(propertyId)).data;
            this.computeAverages(); this.computeTopPicks();
            this.revForms[propertyId].reset({ rating: 5, comment: '' });
            this.revOk[propertyId] = true;
        } catch (e: any) {
            this.revErr[propertyId] = e?.response?.data ?? 'Failed to post review.';
        }
    }

    messageOwner(ownerId: number, propertyId: number) {
        this.router.navigate(['/messages'], { queryParams: { to: ownerId, propertyId } });
    }

}
