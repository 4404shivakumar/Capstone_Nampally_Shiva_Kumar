import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

export const roleGuard = (role: 'Admin'|'Owner'|'Renter'): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const current = (auth.role() || '').toLowerCase();
  if (auth.isLoggedIn() && current === role.toLowerCase()) return true;
  router.navigateByUrl('/login');
  return false;
};
