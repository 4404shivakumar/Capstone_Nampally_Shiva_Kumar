import { Injectable } from '@angular/core';
import { api } from './api';
import { PropertyDto } from './models/property.model';

export interface PropertyCreateDto {
  title: string;
  location: string;
  type: string;
  features?: string | null;
  description?: string | null;
  pricePerNight: number;
}

/** Origin to convert relative file paths into absolute URLs for <img src> */
const API_ORIGIN = new URL(api.defaults.baseURL || '/', window.location.href).origin;
/** Convert relative -> absolute */
const toAbs = (p: string) => (p?.startsWith('http') ? p : `${API_ORIGIN}/${(p || '').replace(/^\//, '')}`);
/** Extract the filename from a URL (used for delete-by-URL) */
const baseName = (url: string) => decodeURIComponent((url?.split('/')?.pop() || '').split('?')[0]);

@Injectable({ providedIn: 'root' })
export class PropertyService {
  // ---- CRUD ----
  list() {
    return api.get<PropertyDto[]>('/Properties');
  }
  get(id: number) {
    return api.get<PropertyDto>(`/Properties/${id}`);
  }
  create(input: PropertyCreateDto) {
    return api.post<{ id: number }>('/Properties', input);
  }
  update(id: number, input: PropertyCreateDto) {
    return api.put<void>(`/Properties/${id}`, input);
  }
  remove(id: number) {
    return api.delete<void>(`/Properties/${id}`);
  }

  // ---- Images ----
  images(id: number) {
    return api.get<string[]>(`/Properties/${id}/images`);
  }

  /** Server-side delete by image name (filename only, no path) */
  deleteImage(id: number, name: string) {
    // axios will URL-encode query params; name should be raw (server will decode)
    return api.delete<void>(`/Properties/${id}/images`, { params: { name } });
  }

  /** Convenience: delete by full image URL */
  deleteImageByUrl(id: number, url: string) {
    const name = baseName(url);
    if (!name) throw new Error('Invalid image URL');
    return this.deleteImage(id, name);
  }

  uploadImages(id: number, files: File[]) {
    const fd = new FormData();
    files.forEach(f => fd.append('files', f));
    return api.post<void>(`/Properties/${id}/images/batch`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  async imagesAbs(
    id: number,
    opts?: { bustCache?: boolean }
  ): Promise<{ data: string[] }> {
    const { data } = await this.images(id);
    const t = Date.now();
    const withBust = (u: string) => {
      const abs = toAbs(u);
      if (!opts?.bustCache) return abs;
      const sep = abs.includes('?') ? '&' : '?';
      return `${abs}${sep}_=${t}`;
    };
    return { data: (data || []).map(withBust) };
  }

  async getAbsoluteImageUrls(
    id: number,
    opts?: { bustCache?: boolean }
  ): Promise<string[]> {
    const { data } = await this.imagesAbs(id, opts);
    return data;
  }

  // ---- Client-side search (fallback) ----
  /** Simple client-side search helper (used by renter browse) */
  async search(q: { location?: string; type?: string }): Promise<{ data: PropertyDto[] }> {
    const { data } = await this.list();
    let items = data || [];
    if (q.location) {
      const L = q.location.toLowerCase();
      items = items.filter(x => (x.location || '').toLowerCase().includes(L));
    }
    if (q.type) {
      items = items.filter(x => x.type === q.type);
    }
    return { data: items };
  }
}
