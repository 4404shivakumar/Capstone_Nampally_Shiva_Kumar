
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { Router } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h4>Login</h4>
    <form [formGroup]="f" (ngSubmit)="submit()" class="vstack gap-2">
      <div>
        <label class="form-label">Email</label>
        <input class="form-control" formControlName="email" type="email">
      </div>
      <div>
        <label class="form-label">Password</label>
        <input class="form-control" formControlName="password" type="password">
      </div>
      <button class="btn btn-primary" [disabled]="f.invalid || loading">Login</button>

      <div class="alert alert-danger mt-3 py-2 px-3" *ngIf="err">{{ err }}</div>
    </form>
  `,
  styleUrls:['./login.component.scss']
})
export class LoginComponent {

  f!: FormGroup;
  loading = false; err = '';
  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.f = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }
  async submit() {
    this.err=''; this.loading=true;
    try {
      await this.auth.login(this.f.getRawValue() as any);
      const role = this.auth.role();
      const target = role === 'Admin' ? '/admin' : role === 'Owner' ? '/owner' : '/renter';
      this.router.navigateByUrl(target);
    } catch (e:any){
      const status = e?.response?.status;
      const body   = e?.response?.data;
      if (status === 401) this.err = 'Invalid email or password.';
      else if (typeof body === 'string') this.err = 'Something went wrong. Please try again.';
      else this.err = body?.message || 'Login failed.';
    } finally { this.loading=false; }
  }
}
