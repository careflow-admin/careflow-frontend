import type { Medicamento } from './medicamento';

export interface RecetaMedica {
  id?: number;
  id_receta?: number;
  id_historial?: number;
  historial_id?: number;
  id_medicamento?: number;
  medicamento_id?: number;
  dosis?: string | null;
  frecuencia?: string | null;
  duracion?: string | null;
  indicaciones?: string | null;
  medicamento?: Medicamento;
}

export interface RecetaMedicaCreatePayload {
  id_historial: number;
  id_medicamento: number;
  dosis?: string | null;
  frecuencia?: string | null;
  duracion?: string | null;
  indicaciones?: string | null;
}

export interface RecetaMedicaUpdatePayload {
  id_medicamento?: number;
  dosis?: string | null;
  frecuencia?: string | null;
  duracion?: string | null;
  indicaciones?: string | null;
}
