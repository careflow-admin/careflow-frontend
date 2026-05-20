import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  Medicamento,
  MedicamentoCreatePayload,
  MedicamentoUpdatePayload
} from '../interfaces/medicamento';

@Injectable({ providedIn: 'root' })
export class MedicamentoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(): Observable<Medicamento[]> {
    return this.http.get<Medicamento[]>(`${this.baseUrl}/medicamentos/`);
  }

  getById(id: number): Observable<Medicamento> {
    return this.http.get<Medicamento>(`${this.baseUrl}/medicamentos/${id}/`);
  }

  create(payload: MedicamentoCreatePayload): Observable<Medicamento> {
    return this.http.post<Medicamento>(`${this.baseUrl}/medicamentos/`, payload);
  }

  update(id: number, payload: MedicamentoUpdatePayload): Observable<Medicamento> {
    return this.http.patch<Medicamento>(`${this.baseUrl}/medicamentos/${id}/`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/medicamentos/${id}/`);
  }
}
