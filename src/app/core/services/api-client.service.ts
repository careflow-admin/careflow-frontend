import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AuthSessionService } from './auth-session.service';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
  requiresAuth?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const url = `${environment.BASE_URL}${path}`;
    const headers = new Headers(options.headers ?? {});

    if (options.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const requiresAuth = options.requiresAuth ?? true;
    if (requiresAuth) {
      const token = this.session.getToken();
      if (!token) {
        throw new ApiError(401, 'Debes iniciar sesion para continuar.');
      }
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
      const message = await this.getErrorMessage(response);

      if (response.status === 401) {
        this.session.clear();
        void this.router.navigate(['/auth/login']);
      }

      throw new ApiError(response.status, message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  private async getErrorMessage(response: Response): Promise<string> {
    const fallback = response.status >= 500
      ? 'Ocurrio un error en el servidor. Intenta mas tarde.'
      : 'No pudimos completar la solicitud. Verifica tus datos.';

    try {
      const data = (await response.clone().json()) as { message?: string } | string;
      if (typeof data === 'string' && data.trim()) {
        return data;
      }
      if (typeof data === 'object' && data?.message) {
        return data.message;
      }
    } catch {
      // Ignore parsing errors.
    }

    return fallback;
  }
}
