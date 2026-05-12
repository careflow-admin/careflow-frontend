import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { Cita, CitaCreatePayload, CitaUpdatePayload } from '../interfaces/cita';

@Injectable({ providedIn: 'root' })
export class CitaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(): Observable<Cita[]> {
    return this.http.get<Cita[]>(`${this.baseUrl}/citas/`);
  }

  getById(id: number): Observable<Cita> {
    return this.http.get<Cita>(`${this.baseUrl}/citas/${id}/`);
  }

  getByPaciente(pacienteId: number): Observable<Cita[]> {
    const params = new HttpParams().set('paciente_id', pacienteId.toString());
    return this.http.get<Cita[]>(`${this.baseUrl}/citas/`, { params });
  }

  getByMedico(medicoId: number): Observable<Cita[]> {
    const params = new HttpParams().set('medico_id', medicoId.toString());
    return this.http.get<Cita[]>(`${this.baseUrl}/citas/`, { params });
  }

  create(payload: CitaCreatePayload): Observable<Cita> {
    return this.http.post<Cita>(`${this.baseUrl}/citas/`, payload);
  }

  update(id: number, payload: CitaUpdatePayload): Observable<Cita> {
    return this.http.patch<Cita>(`${this.baseUrl}/citas/${id}/`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/citas/${id}/`);
  }
}
