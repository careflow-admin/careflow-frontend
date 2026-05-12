import { Injectable } from '@angular/core';

const ACCESS_TOKEN_KEY = 'access_token';
const TOKEN_TYPE_KEY = 'token_type';

@Injectable({ providedIn: 'root' })
export class AuthStorageService {
  getAccessToken(): string | null {
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  getTokenType(): string | null {
    try {
      return localStorage.getItem(TOKEN_TYPE_KEY);
    } catch {
      return null;
    }
  }

  setToken(accessToken: string, tokenType: string): void {
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(TOKEN_TYPE_KEY, tokenType);
    } catch {
      // Ignore storage write failures.
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(TOKEN_TYPE_KEY);
    } catch {
      // Ignore storage write failures.
    }
  }
}
