import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard-guard';
import { roleGuard } from './guards/role.guard-guard';
import { OwnerPropertiesComponent } from './properties/owner-properties/owner-properties.component';
export const routes: Routes = [
  // Public
  { path: '', loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) },
  { path: 'login', loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent) },
  { path: 'properties/:id', loadComponent: () => import('./properties/property-detail/property-detail.component').then(m => m.PropertyDetailComponent) },

  // Admin
  { path: 'admin', canActivate: [authGuard, roleGuard('Admin')], loadComponent: () => import('./features/dashboards/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
  { path: 'admin/users', canActivate: [authGuard, roleGuard('Admin')], loadComponent: () => import('./admin/admin-users/admin-users.component').then(m => m.AdminUsersComponent) },

  // Owner
  { path: 'owner', canActivate: [authGuard, roleGuard('Owner')], loadComponent: () => import('./features/dashboards/owner-dashboard.component').then(m => m.OwnerDashboardComponent) },
  
  {
  path: 'reservations/owner',
  canActivate: [authGuard, roleGuard('Owner')],
  loadComponent: () =>
    import('./reservations/owner-reservations/owner-reservations.component')
      .then(m => m.OwnerReservationsComponent),
  },

  { path: 'owner/reservations', redirectTo: '/reservations/owner', pathMatch: 'full' },
  // Lazy owner-properties (loadComponent, lazy chunk)
   {
    path: 'owner/properties',
    canActivate: [authGuard, roleGuard('Owner')],
    loadComponent: () =>
      import('./properties/owner-properties/owner-properties.component')
        .then(m => m.OwnerPropertiesComponent),
  },

  // Renter
  { path: 'renter', canActivate: [authGuard, roleGuard('Renter')], loadComponent: () => import('./features/dashboards/renter-dashboard.component').then(m => m.RenterDashboardComponent) },
  { path: 'renter/browse', canActivate: [authGuard, roleGuard('Renter')], loadComponent: () => import('./features/renter/renter-browse.component').then(m => m.RenterBrowseComponent) },
  { path: 'me/reservations', canActivate: [authGuard, roleGuard('Renter')], loadComponent: () => import('./reservations/my-reservations/my-reservations.component').then(m => m.MyReservationsComponent) },

  // Messages (logged-in)
  { path: 'messages', canActivate: [authGuard], loadComponent: () => import('./messages/compose-message/compose-message.component').then(m => m.ComposeMessageComponent) },
  { path: 'messages/inbox', canActivate: [authGuard], loadComponent: () => import('./messages/inbox/inbox.component').then(m => m.InboxComponent) },
  { path: 'messages/sent', canActivate: [authGuard], loadComponent: () => import('./messages/sent/sent.component').then(m => m.SentComponent) },

  // Fallback
  { path: '**', redirectTo: '' }
];
