import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LoginRequestDto, LoginResponseDto } from './auth.dto';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  constructor(private readonly api: ApiService) {}

  login(payload: LoginRequestDto): Observable<LoginResponseDto> {
    return this.api.post<LoginResponseDto, LoginRequestDto>('/auth/login', payload);
  }
}
