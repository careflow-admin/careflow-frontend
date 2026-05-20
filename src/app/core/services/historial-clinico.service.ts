import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  HistorialClinico,
  HistorialClinicoCreatePayload,
  HistorialClinicoUpdatePayload
} from '../interfaces/historial-clinico';

@Injectable({ providedIn: 'root' })
export class HistorialClinicoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(filters?: { pacienteId?: number; medicoId?: number }): Observable<HistorialClinico[]> {
    let params = new HttpParams();

    if (filters?.pacienteId) {
      params = params.set('paciente_id', filters.pacienteId.toString());
    }

    if (filters?.medicoId) {
      params = params.set('medico_id', filters.medicoId.toString());
    }

    return this.http.get<HistorialClinico[]>(`${this.baseUrl}/historiales-clinicos/`, { params });
  }

  getById(id: number): Observable<HistorialClinico> {
    return this.http.get<HistorialClinico>(`${this.baseUrl}/historiales-clinicos/${id}/`);
  }

  create(payload: HistorialClinicoCreatePayload): Observable<HistorialClinico> {
    return this.http.post<HistorialClinico>(`${this.baseUrl}/historiales-clinicos/`, payload);
  }

  update(id: number, payload: HistorialClinicoUpdatePayload): Observable<HistorialClinico> {
    return this.http.patch<HistorialClinico>(`${this.baseUrl}/historiales-clinicos/${id}/`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/historiales-clinicos/${id}/`);
  }
}
