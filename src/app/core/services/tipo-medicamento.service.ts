import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  TipoMedicamento,
  TipoMedicamentoCreatePayload,
  TipoMedicamentoUpdatePayload
} from '../interfaces/tipo-medicamento';

@Injectable({ providedIn: 'root' })
export class TipoMedicamentoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getAll(): Observable<TipoMedicamento[]> {
    return this.http.get<TipoMedicamento[]>(`${this.baseUrl}/tipos-medicamento/`);
  }

  getById(id: number): Observable<TipoMedicamento> {
    return this.http.get<TipoMedicamento>(`${this.baseUrl}/tipos-medicamento/${id}/`);
  }

  create(payload: TipoMedicamentoCreatePayload): Observable<TipoMedicamento> {
    return this.http.post<TipoMedicamento>(`${this.baseUrl}/tipos-medicamento/`, payload);
  }

  update(id: number, payload: TipoMedicamentoUpdatePayload): Observable<TipoMedicamento> {
    return this.http.patch<TipoMedicamento>(`${this.baseUrl}/tipos-medicamento/${id}/`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/tipos-medicamento/${id}/`);
  }
}
