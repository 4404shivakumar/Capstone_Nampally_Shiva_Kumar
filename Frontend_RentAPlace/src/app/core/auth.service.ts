import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { api } from './api';
import { jwtDecode } from 'jwt-decode';

interface LoginDto { email: string; password: string; }
interface RegisterDto { fullName: string; email: string; password: string; role: 'Admin' | 'Owner' | 'Renter'; }
type LoginResponse = string;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly key = 'rp_token';
  private readonly SKEW_SEC = 30; // optional clock skew

  constructor(private router: Router) {
    this.hydrateAuthHeader(); // set header if token already in sessionStorage
  }

  async register(dto: RegisterDto) {
    await api.post('/Users/register', dto);
  }

  async login(dto: LoginDto) {
    const { data: token } = await api.post<LoginResponse>('/Users/login', dto);
    sessionStorage.setItem(this.key, token);
    this.setAuthHeader(token);
    return token; // JWT
  }

  logout(): void {
    try { sessionStorage.removeItem(this.key); } catch { /* noop */ }
    delete (api.defaults.headers as any)?.common?.Authorization;
  }

  token(): string | null {
    return (typeof sessionStorage !== 'undefined') ? sessionStorage.getItem(this.key) : null;
  }

  private setAuthHeader(token: string) {
    (api.defaults.headers as any).common = (api.defaults.headers as any).common || {};
    (api.defaults.headers as any).common.Authorization = `Bearer ${token}`;
  }

  private hydrateAuthHeader() {
    const t = this.token();
    if (t) this.setAuthHeader(t);
  }

  private payload(): any | null {
    const t = this.token();
    if (!t) return null;
    try { return jwtDecode<any>(t); } catch { return null; }
  }

  /** Return exp (epoch seconds) or null if invalid/missing */
  private expiresAtSec(): number | null {
    const exp = this.payload()?.exp;
    return (typeof exp === 'number' && Number.isFinite(exp)) ? exp : null;
  }

  /** Is token valid now (strict; requires a valid exp) */
  isLoggedIn(): boolean {
    const exp = this.expiresAtSec();
    if (exp == null) return false; // safer than treating missing exp as logged-in
    const now = Math.floor(Date.now() / 1000);
    return now + this.SKEW_SEC < exp;
  }

  /** Seconds until expiry (negative if already expired) */
  secondsUntilExpiry(): number | null {
    const exp = this.expiresAtSec();
    if (exp == null) return null;
    const now = Math.floor(Date.now() / 1000);
    return exp - now;
  }

  /** Human-readable remaining time, e.g. "45m", "2h 3m", "expired" */
  timeLeft(): string {
    const s = this.secondsUntilExpiry();
    if (s == null) return 'unknown';
    if (s <= 0) return 'expired';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  role(): 'Admin' | 'Owner' | 'Renter' | null {
  const p = this.payload();
  // accept multiple common places and array forms
  let raw: any =
    p?.role ??
    p?.Role ??
    p?.roles ??
    p?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
    null;

  if (Array.isArray(raw)) raw = raw[0];
  if (raw == null) return null;

  const s = String(raw).trim().toLowerCase();
  if (s === 'owner')  return 'Owner';
  if (s === 'admin')  return 'Admin';
  if (s === 'renter') return 'Renter';
  return null;
}

  userId(): number | null {
    const p = this.payload();
    const raw =
      p?.nameid ??
      p?.NameId ??
      p?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
      p?.sub;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  userName(): string | null {
    const p = this.payload();
    return p?.fullName ?? p?.name ?? p?.given_name ?? p?.unique_name ?? null;
  }

  email(): string | null {
    const p = this.payload();
    return p?.email ?? p?.upn ?? null;
  }
}
