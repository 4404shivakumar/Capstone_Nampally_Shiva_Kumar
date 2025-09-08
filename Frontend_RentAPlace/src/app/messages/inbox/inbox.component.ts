import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MessageService, MessageDto } from '../../core/message.service';
import { AuthService } from '../../core/auth.service';

@Component({
  standalone: true,
  selector: 'app-inbox',
  imports: [CommonModule, RouterModule],
  templateUrl: './inbox.component.html',
  styleUrls: ['./indox.component.scss']
})
export class InboxComponent implements OnInit {
  items: MessageDto[] = [];
  err = '';
  constructor(private svc: MessageService, private auth: AuthService, private router: Router) {}
  trackById = (_: number, m: MessageDto) => m.id;

  async ngOnInit(){ await this.refresh(); }
  async refresh(){
    this.err = '';
    const me = this.auth.userId();
    if (!me) { this.err = 'Please login first.'; return; }
    try { this.items = (await this.svc.inbox(me)).data; }
    catch (e:any){ this.err = e?.response?.data || 'Failed to load inbox.'; }
  }
  reply(to: number, propertyId: number){
    this.router.navigate(['/messages'], { queryParams: { to, propertyId } });
  }
}
