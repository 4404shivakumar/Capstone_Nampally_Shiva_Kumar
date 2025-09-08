
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PropertyService } from '../../core/property.service';

@Component({
  standalone: true,
  selector: 'app-image-upload',
  imports: [CommonModule],
  templateUrl: './image-upload.component.html',
  styleUrls:['./image-upload.component.scss']
})
export class ImageUploadComponent {
  @Input() propertyId!: number;
  files: File[] = [];
  msg = '';

  constructor(private svc: PropertyService) {}

  pick(e: Event) {
    const input = e.target as HTMLInputElement;
    this.files = Array.from(input.files ?? []);
  }

  async upload() {
    await this.svc.uploadImages(this.propertyId, this.files);
    this.msg = 'Uploaded!';
    this.files = [];
  }
}
