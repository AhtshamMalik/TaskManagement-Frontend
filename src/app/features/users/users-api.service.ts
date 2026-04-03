import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

export interface SystemUser {
  userId: number;
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  constructor(private readonly api: ApiService) {}

  getUsers(): Observable<SystemUser[]> {
    return this.api.get<SystemUser[]>('/users');
  }
}
