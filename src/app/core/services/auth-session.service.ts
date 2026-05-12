import { computed, Injectable, inject, signal } from '@angular/core';

import type { AuthUser, LoginResponse } from '../interfaces/auth';
import { AuthStorageService } from './auth-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly storage = inject(AuthStorageService);
  private readonly accessToken = signal<string | null>(null);
  private readonly tokenType = signal<string | null>(null);
  private readonly user = signal<AuthUser | null>(null);

  readonly isAuthenticated = computed(() => !!this.accessToken());

  constructor() {
    const accessToken = this.storage.getAccessToken();
    const tokenType = this.storage.getTokenType();

    if (accessToken) {
      this.accessToken.set(accessToken);
    }

    if (tokenType) {
      this.tokenType.set(tokenType);
    }
  }

  setSession(response: LoginResponse): void {
    this.accessToken.set(response.access_token);
    this.tokenType.set(response.token_type);
    this.user.set(response.usuario);
    this.storage.setToken(response.access_token, response.token_type);
  }

  setToken(accessToken: string, tokenType: string): void {
    this.accessToken.set(accessToken);
    this.tokenType.set(tokenType);
    this.storage.setToken(accessToken, tokenType);
  }

  clear(): void {
    this.accessToken.set(null);
    this.tokenType.set(null);
    this.user.set(null);
    this.storage.clear();
  }

  getToken(): string | null {
    return this.accessToken() ?? this.storage.getAccessToken();
  }

  getTokenType(): string | null {
    return this.tokenType() ?? this.storage.getTokenType();
  }

  getUser(): AuthUser | null {
    return this.user();
  }
}
