import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
  year = new Date().getFullYear();
  constructor(private auth: AuthService, private router: Router) { }
  isLoggedIn = () => this.auth.isLoggedIn();
  role = () => this.auth.role();
  get dashboardLink(): string {
  const r = (this.auth.role() || '').toLowerCase();
  if (r === 'owner') return '/owner';
  if (r === 'admin') return '/admin';
  return '/renter';
}
   navOpen = false;
   toggleNav() { this.navOpen = !this.navOpen; }
  closeNav()  { this.navOpen = false; }

  async logout() {
    this.auth.logout();
    
    await this.router.navigateByUrl('/', { replaceUrl: true });

    if (location.hash && !location.hash.startsWith('#/')) {
      location.hash = '#/';
    }
  }
}
