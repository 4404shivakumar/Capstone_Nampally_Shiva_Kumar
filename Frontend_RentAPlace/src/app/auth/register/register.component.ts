
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  standalone: true,
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
<h4>Register</h4>
    <form [formGroup]="f" (ngSubmit)="submit()" class="vstack gap-2">
      <div><label class="form-label">Full Name</label><input class="form-control" formControlName="fullName"></div>
      <div><label class="form-label">Email</label><input class="form-control" formControlName="email" type="email"></div>
      <div><label class="form-label">Password</label><input class="form-control" formControlName="password" type="password"></div>
      <div>
        <label class="form-label">Role</label>
        <select class="form-select" formControlName="role">
          <option value="Renter">Renter</option>
          <option value="Owner">Owner</option>
        </select>
      </div>
      <button class="btn btn-success" [disabled]="f.invalid || loading">Create account</button>

      <div class="alert alert-success mt-3 py-2 px-3" *ngIf="ok">Registered! You can login now.</div>
      <div class="alert alert-danger mt-3 py-2 px-3" *ngIf="err">{{ err }}</div>
    </form>
  `,
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  f!: FormGroup;   // declare only
  loading = false;
  ok = false;
  err = '';

  constructor(private fb: FormBuilder, private auth: AuthService) {
    // Initialize inside constructor
    this.f = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      role: ['Renter', Validators.required]
    });
  }

  async submit() {
    this.err = '';
    this.ok = false;
    this.loading = true;
    try {
      
      await this.auth.register(this.f.getRawValue() as any);
      console.log(this.f);
      this.ok = true;
      this.f.reset({ fullName:'', email:'', password:'', role:'Renter' });
      this.f.markAsPristine(); this.f.markAsUntouched();
    } catch (e: any) {
      this.err = e?.response?.data ?? 'Registration failed';
    } finally {
      this.loading = false;
    }
  }
}
