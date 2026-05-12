import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import type { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { HorarioDisponibilidad } from '../interfaces/horario';

@Injectable({ providedIn: 'root' })
export class HorarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.BASE_URL;

  getDisponibilidad(medicoId: number): Observable<HorarioDisponibilidad[]> {
    return this.http
      .get<unknown>(`${this.baseUrl}/horarios/medico/${medicoId}/disponibilidad/`)
      .pipe(map((response) => this.normalizeDisponibilidad(response)));
  }

  private normalizeDisponibilidad(response: unknown): HorarioDisponibilidad[] {
    if (!Array.isArray(response)) {
      return [];
    }

    return response.filter((item) => this.isDisponibilidad(item)).map((item) => item);
  }

  private isDisponibilidad(value: unknown): value is HorarioDisponibilidad {
    return (
      typeof value === 'object' &&
      value !== null &&
      'dia' in value &&
      'hora_inicio' in value &&
      'hora_fin' in value &&
      typeof (value as { dia: unknown }).dia === 'string' &&
      typeof (value as { hora_inicio: unknown }).hora_inicio === 'string' &&
      typeof (value as { hora_fin: unknown }).hora_fin === 'string'
    );
  }
}
