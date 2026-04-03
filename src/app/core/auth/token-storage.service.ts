import { Injectable } from '@angular/core';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly STORAGE_KEY = 'ta_current_user';

  saveUser(user: User, rememberMe: boolean): void {
    if (rememberMe) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    }
  }

  loadUser(): User | null {
    const raw =
      sessionStorage.getItem(this.STORAGE_KEY) ??
      localStorage.getItem(this.STORAGE_KEY);

    if (!raw) return null;

    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  clear(): void {
    sessionStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  getToken(): string | null {
    const user = this.loadUser();
    return user?.accessToken ?? null;
  }
}
