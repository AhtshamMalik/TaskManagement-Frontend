import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { AuthCredentials } from '../models/auth-credentials.model';
import { User } from '../models/user.model';
import { AuthApiService } from './auth-api.service';
import { TokenStorageService } from './token-storage.service';
import { LoggerService } from '../logger.service';
import { PermissionService } from './permission.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _currentUser$: BehaviorSubject<User | null>;
  public readonly currentUser$: Observable<User | null>;

  constructor(
    private readonly authApi: AuthApiService,
    private readonly tokenStorage: TokenStorageService,
    private readonly logger: LoggerService,
    private readonly permissionService: PermissionService
  ) {
    const storedUser = this.tokenStorage.loadUser();
    this._currentUser$ = new BehaviorSubject<User | null>(storedUser);
    this.currentUser$ = this._currentUser$.asObservable();

    if (storedUser?.accessToken) {
      this.permissionService.refreshPermissions();
    }
  }

  get currentUser(): User | null {
    return this._currentUser$.value;
  }

  isAuthenticated(): boolean {
    return !!this._currentUser$.value?.accessToken;
  }

  login(credentials: AuthCredentials, rememberMe: boolean): Observable<User> {
    return this.authApi.login(credentials).pipe(
      tap(res => this.logger.log('Raw API Response:', res)),
      map((res: any) => {
        const user: User = {
          userId: res.userId ?? res.user?.userId,
          email: res.email ?? res.user?.email,
          accessToken: res.accessToken ?? res.user?.accessToken,
        };

        this._currentUser$.next(user);
        this.tokenStorage.saveUser(user, rememberMe);
        this.permissionService.refreshPermissions();

        return user;
      }),
      catchError((err) => throwError(() => this.mapLoginError(err)))
    );
  }

  logout(): void {
    this._currentUser$.next(null);
    this.tokenStorage.clear();
  }

  private mapLoginError(err: any): Error {
    this.logger.error('Login error details:', err);
    const status = err?.status;

    if (status === 0) return new Error('Cannot reach server. Check API URL / internet.');
    if (status === 400) return new Error('Invalid request. Please try again.');
    if (status === 401) return new Error('Invalid username or password.');
    if (status === 500) return new Error('Server error. Please try later.');

    return new Error('Login failed. Please try again.');
  }
}
