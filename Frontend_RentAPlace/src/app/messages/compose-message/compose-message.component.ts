import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from '../../core/message.service';
import { AuthService } from '../../core/auth.service';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-compose-message',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './compose-message.component.html',
  styleUrls: ['./compose-message.component.scss']
})
export class ComposeMessageComponent implements OnInit, OnDestroy {
  f: FormGroup;
  loading = false;
  ok = false;
  err = '';
  private qpSub?: Subscription;

  constructor(
    fb: FormBuilder,
    private route: ActivatedRoute,
    private svc: MessageService,
    private auth: AuthService
  ) {
    this.f = fb.group({
      toUserId: [0, [Validators.required, Validators.min(1)]],
      propertyId: [0, [Validators.required, Validators.min(1)]],
      content: ['', Validators.required]
    });
  }

  

  ngOnInit(): void {
    // Keep inputs in sync with ?to=&propertyId= (works even if already on /messages)
    this.qpSub = this.route.queryParamMap.subscribe(params => {
      const to = Number(params.get('to'));
      const prop = Number(params.get('propertyId'));

      const patch: Partial<Record<'toUserId' | 'propertyId', number>> = {};
      if (!Number.isNaN(to) && to > 0) patch.toUserId = to;
      if (!Number.isNaN(prop) && prop > 0) patch.propertyId = prop;

      if (Object.keys(patch).length) {
        this.f.patchValue(patch, { emitEvent: false });
      }
    });
  }

  ngOnDestroy(): void {
    this.qpSub?.unsubscribe();
  }

  async send() {
    this.ok = false; this.err = ''; this.loading = true;
    try {
      const me = this.auth.userId();
      if (!me) { this.err = 'Please login first.'; return; }

      const v = this.f.getRawValue();
      await this.svc.send({
        senderId: me,
        receiverId: Number(v.toUserId),
        propertyId: Number(v.propertyId),
        content: String(v.content).trim()
      });


      this.ok = true;
      this.f.patchValue({ content: '' });
      this.f.get('content')?.markAsPristine();
      this.f.get('content')?.markAsUntouched();
    } catch (e: any) {
      this.err = e?.response?.data ?? 'Failed to send';
    } finally {
      this.loading = false;
    }
  }
}
