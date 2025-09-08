
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { PropertyService } from '../../core/property.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component'; // <-- same folder
import { FormsModule } from '@angular/forms';
@Component({
  standalone: true,
  selector: 'app-property-form',
  imports: [CommonModule, ReactiveFormsModule, ImageUploadComponent, FormsModule],
  templateUrl: './property-form.component.html',
  styleUrls: ['./property-form.component.scss']
})
export class PropertyFormComponent implements OnInit {
  id?: number;
  isEdit = false;
  f!: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private svc: PropertyService,
    private router: Router
  ) {
    this.f = this.fb.group({
      title: ['', Validators.required],
      location: ['', Validators.required],
      type: ['apartment', Validators.required],
      features: [''],
      description: [''],
      pricePerNight: [1000, [Validators.required, Validators.min(1)]]
    });
  }

  async ngOnInit() {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.isEdit = true;
      const { data } = await this.svc.get(this.id);
      this.f.patchValue(data as any);
    }
  }

  async save() {
    const v = this.f.getRawValue();
    if (this.isEdit) {
      await this.svc.update(this.id!, v as any);
    } else {
      const { data } = await this.svc.create(v as any);
      this.id = (data as any).id ?? data;
      this.isEdit = true;
    }
    this.router.navigateByUrl('/owner/properties');
  }
}

