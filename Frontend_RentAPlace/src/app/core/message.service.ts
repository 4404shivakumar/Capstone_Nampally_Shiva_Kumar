import { Injectable } from '@angular/core';
import { msgApi } from './api';

export interface MessageDto {
  id: number;
  senderId: number;
  receiverId: number;
  propertyId: number;
  content: string;
  sentAt: string;
}

export interface MessageCreateDto {
  senderId: number;
  receiverId: number;
  propertyId: number;
  content: string;
  sentAt?: string;
}

@Injectable({ providedIn: 'root' })
export class MessageService {
  send(input: MessageCreateDto) {
    return msgApi.post('/Messages', input);
  }
  inbox(userId: number) {
    return msgApi.get<MessageDto[]>(`/Messages/inbox/${userId}`);
  }
  sent(userId: number) {
    return msgApi.get<MessageDto[]>(`/Messages/sent/${userId}`);
  }
}
