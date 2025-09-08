export interface RegisterDto { fullName: string; email: string; password: string; role: 'Admin'|'Owner'|'Renter'; }
export interface LoginDto { email: string; password: string; }
export type LoginResponse = string; // JWT token from /api/users/login