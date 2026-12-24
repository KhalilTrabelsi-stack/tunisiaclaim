import { Injectable, signal } from '@angular/core';

/**
 * Access token en mémoire uniquement (pas de localStorage : anti-XSS).
 * Persistance de session = refresh token httpOnly relu au démarrage via /auth/refresh.
 */
@Injectable({ providedIn: 'root' })
export class TokenStore {
  readonly token = signal<string | null>(null);

  set(token: string | null): void {
    this.token.set(token);
  }

  clear(): void {
    this.token.set(null);
  }

  get(): string | null {
    return this.token();
  }
}
