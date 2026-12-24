import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models/models';
import { TokenStore } from './token-store.service';

export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload {
  email: string; password: string; nom: string; prenom: string;
  ville?: string; role?: 'CLIENT' | 'VENDEUR';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStore = inject(TokenStore);
  private readonly api = environment.apiUrl;

  readonly currentUser = signal<User | null>(null);
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/auth/login`, payload, { withCredentials: true })
      .pipe(tap((res) => this.applyAuth(res)));
  }

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/auth/register`, payload, { withCredentials: true })
      .pipe(tap((res) => this.applyAuth(res)));
  }

  /** Restaure la session depuis le cookie refresh httpOnly (démarrage / guard). */
  restoreSession(): Observable<boolean> {
    if (this.currentUser()) return of(true);
    return this.http.post<AuthResponse>(`${this.api}/auth/refresh`, {}, { withCredentials: true }).pipe(
      tap((res) => this.applyAuth(res)),
      map(() => true),
      catchError(() => { this.clear(); return of(false); }),
    );
  }

  logout(): void {
    this.http.post(`${this.api}/auth/logout`, {}, { withCredentials: true }).subscribe({
      complete: () => this.clear(),
      error: () => this.clear(),
    });
    this.clear();
  }

  /** Recharge le profil (après édition de profil). */
  refreshMe(): Observable<User> {
    return this.http.get<User>(`${this.api}/auth/me`).pipe(
      tap((user) => this.currentUser.set(user)),
    );
  }

  private applyAuth(res: AuthResponse): void {
    this.tokenStore.set(res.accessToken);
    this.currentUser.set(res.user);
  }

  private clear(): void {
    this.tokenStore.clear();
    this.currentUser.set(null);
  }
}
