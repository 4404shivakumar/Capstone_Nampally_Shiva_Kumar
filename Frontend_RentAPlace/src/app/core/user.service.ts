import { Injectable } from '@angular/core';
import { api } from './api';
import { UserDto } from './models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  list(){ return api.get<UserDto[]>('/Users'); }
  update(id: number, dto: Partial<UserDto>){ return api.put<void>(`/Users/${id}`, dto); }
  remove(id: number){ return api.delete<void>(`/Users/${id}`); }
}

