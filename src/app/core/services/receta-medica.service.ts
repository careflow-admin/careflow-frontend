import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { RecetaMedica, RecetaMedicaCreatePayload, RecetaMedicaUpdatePayload } from '../interfaces/receta-medica';

@Injectable({ providedIn: 'root' })
export class RecetaMedicaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(filters?: { historialId?: number }): Observable<RecetaMedica[]> {
    let params = new HttpParams();

    if (filters?.historialId) {
      params = params.set('id_historial', filters.historialId.toString());
    }

    return this.http.get<RecetaMedica[]>(`${this.baseUrl}/recetas-medicas/`, { params });
  }

  getById(id: number): Observable<RecetaMedica> {
    return this.http.get<RecetaMedica>(`${this.baseUrl}/recetas-medicas/${id}/`);
  }

  create(payload: RecetaMedicaCreatePayload): Observable<RecetaMedica> {
    return this.http.post<RecetaMedica>(`${this.baseUrl}/recetas-medicas/`, payload);
  }

  update(id: number, payload: RecetaMedicaUpdatePayload): Observable<RecetaMedica> {
    return this.http.patch<RecetaMedica>(`${this.baseUrl}/recetas-medicas/${id}/`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/recetas-medicas/${id}/`);
  }
}
