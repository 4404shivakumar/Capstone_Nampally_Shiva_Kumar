import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../../core/user.service';
import { UserDto } from '../../core/models/user.model';

@Component({
  standalone: true,
  selector: 'app-admin-users',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-users.component.html'
})
export class AdminUsersComponent implements OnInit {
  users: UserDto[] = [];
  uForms: Record<number, FormGroup> = {};
  ok = ''; err = '';

  constructor(private fb: FormBuilder, private svc: UserService) {}

  async ngOnInit() {
    const { data } = await this.svc.list();
    this.users = data;
    for (const u of this.users) {
      this.uForms[u.id] = this.fb.group({
        fullName: [u.fullName, Validators.required],
        email: [u.email, [Validators.required, Validators.email]],
        role: [u.role, Validators.required],
      });
    }
  }

  async save(id: number) {
    try {
      await this.svc.update(id, this.uForms[id].getRawValue());
      this.ok = 'Saved.'; this.err = '';
    } catch (e: any) {
      this.err = e?.response?.data || 'Save failed.'; this.ok = '';
    }
  }

  async remove(id: number) {
    if (!confirm('Delete user?')) return;
    try {
      await this.svc.remove(id);
      this.users = this.users.filter(x => x.id !== id);
      delete this.uForms[id];
    } catch (e: any) {
      this.err = e?.response?.data || 'Delete failed.';
    }
  }
}
