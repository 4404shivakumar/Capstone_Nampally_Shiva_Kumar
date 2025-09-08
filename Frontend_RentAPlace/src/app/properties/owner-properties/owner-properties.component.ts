import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

import { AuthService } from '../../core/auth.service';
import { PropertyService, PropertyCreateDto } from '../../core/property.service';
import { PropertyDto } from '../../core/models/property.model';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  selector: 'app-owner-properties',
  imports: [CommonModule, ReactiveFormsModule,FormsModule],
  templateUrl: './owner-properties.component.html',
  styleUrls: ['./owner-properties.component.scss']
})
export class OwnerPropertiesComponent implements OnInit {
  readonly TYPES = ['apartment', 'house', 'villa'] as const;

  me: number | null = null;

  all: PropertyDto[] = [];
  mine: PropertyDto[] = [];
  items: PropertyDto[] = [];

  /** propertyId -> absolute image URLs */
  imagesByProp: Record<number, string[]> = {};

  uForms: Record<number, FormGroup> = {};
  createF: FormGroup;

  loading = false;
  err = '';
  msg = '';
  showAll = false;

  // fallback image
  placeholder = 'assets/default.png';

  constructor(
    private fb: FormBuilder,
    private props: PropertyService,
    private auth: AuthService
  ) {
    this.createF = this.fb.group({
      title: ['', Validators.required],
      location: ['', Validators.required],
      type: ['house', Validators.required],
      description: [''],
      features: [''],
      pricePerNight: [0, [Validators.required, Validators.min(0)]],
    });
  }

  trackById = (_: number, p: PropertyDto) => p.id;
  isMine = (p: PropertyDto) => this.me !== null && p.ownerId === this.me;

  async ngOnInit() {
    
    this.me = (typeof this.auth.userId === 'function' ? this.auth.userId() : (this.auth as any).userId) ?? null;
    await this.loadAll();
    this.applyFilter(false);
  }


  async loadAll() {
    try {
      this.loading = true; this.err = ''; this.msg = '';
      const { data } = await this.props.list();
      this.all = data ?? [];
      this.mine = this.me ? this.all.filter(p => p.ownerId === this.me) : [];
    } catch (e: any) {
      this.err = e?.response?.data || e?.message || 'Failed to load properties.';
    } finally {
      this.loading = false;
    }
  }

  applyFilter(showAll: boolean) {
    this.showAll = showAll;
    this.items = showAll ? [...this.all] : [...this.mine];
    this.rebuildForms(this.items);
    this.loadImagesForVisible();
  }

  rebuildForms(list: PropertyDto[]) {
    this.uForms = {};
    for (const p of list) {
      this.uForms[p.id] = this.fb.group({
        title: [p.title, Validators.required],
        location: [p.location, Validators.required],
        type: [p.type, Validators.required],
        description: [p.description ?? ''],
        features: [p.features ?? ''],
        pricePerNight: [p.pricePerNight ?? 0, [Validators.required, Validators.min(0)]],
      });
    }
  }

  // -------- CRUD --------
  
  async create() {
    if (this.createF.invalid) return;
    try {
      this.loading = true; this.err = ''; this.msg = '';
      await this.props.create(this.createF.getRawValue() as PropertyCreateDto);
      this.msg = 'Created.';
      this.createF.reset({ title: '', location: '', type: 'house', description: '', features: '', pricePerNight: 0 });
      await this.loadAll();
      this.applyFilter(false);
    } catch (e: any) {
      this.err = e?.response?.data || 'Create failed.';
    } finally {
      this.loading = false;
    }
  }

  async save(id: number) {
    try {
      await this.props.update(id, this.uForms[id].getRawValue() as PropertyCreateDto);
      this.msg = 'Saved.';
      await this.loadAll();
      this.applyFilter(this.showAll);
    } catch (e: any) {
      this.err = e?.response?.data || 'Save failed.';
    }
  }

  async remove(id: number) {
    if (!confirm('Delete this property?')) return;
    try {
      await this.props.remove(id);
      this.msg = 'Deleted.';
      await this.loadAll();
      this.applyFilter(this.showAll);
    } catch (e: any) {
      this.err = e?.response?.data || 'Delete failed.';
    }
  }

  // -------- Images --------
  private async loadImagesForVisible() {
    await Promise.all(this.items.map(p => this.refreshImages(p.id, true)));
  }

  async refreshImages(propId: number, bustCache = false) {
    try {
      const { data } = await this.props.imagesAbs(propId, { bustCache });
      this.imagesByProp = { ...this.imagesByProp, [propId]: data || [] };
    } catch {
      this.imagesByProp = { ...this.imagesByProp, [propId]: [] };
    }
  }

  async upload(ev: Event, id: number) {
    const input = ev.target as HTMLInputElement;
    if (!input.files?.length) return;
    try {
      await this.props.uploadImages(id, Array.from(input.files));
      this.msg = `Uploaded ${input.files.length} image(s).`;
      await this.refreshImages(id, true);
    } catch (e: any) {
      this.err = e?.response?.data || 'Upload failed.';
    } finally {
      input.value = '';
    }
  }

  async deleteImage(id: number, url: string) {
    if (!confirm('Delete this image?')) return;

    const next = (this.imagesByProp[id] || []).filter(u => u !== url);
    this.imagesByProp = { ...this.imagesByProp, [id]: next };

    try {
      await this.props.deleteImageByUrl(id, url);
    } catch (e: any) {
      this.err = e?.response?.data || 'Failed to delete image.';
    } finally {
      await this.refreshImages(id, true); // sync + cache-bust
    }
  }

  onImgErr(ev: Event) {
    const el = ev.target as HTMLImageElement;
    if (el && !el.src.endsWith(this.placeholder)) {
      el.src = this.placeholder;
    }
  }
}
