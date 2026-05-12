import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of, tap, throwError } from 'rxjs';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { Usuario } from '../interfaces/usuario';
import { AuthStorageService } from './auth-storage.service';

@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(AuthStorageService);
  private readonly user = signal<Usuario | null>(null);

  getCurrentUser(): Usuario | null {
    return this.user();
  }

  load(force = false): Observable<Usuario> {
    const cached = this.user();
    if (cached && !force) {
      return of(cached);
    }

    return this.http.get<Usuario>(`${environment.BASE_URL}/auth/me`).pipe(
      tap((usuario) => this.user.set(usuario)),
      catchError((error) => {
        this.user.set(null);
        this.storage.clear();
        return throwError(() => error);
      })
    );
  }

  clear(): void {
    this.user.set(null);
  }
}
