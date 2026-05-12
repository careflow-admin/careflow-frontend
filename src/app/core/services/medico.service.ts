import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { Medico } from '../interfaces/medico';

@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(): Observable<Medico[]> {
    return this.http.get<Medico[]>(`${this.baseUrl}/medicos/`);
  }

  getById(id: number): Observable<Medico> {
    return this.http.get<Medico>(`${this.baseUrl}/medicos/${id}/`);
  }
}
