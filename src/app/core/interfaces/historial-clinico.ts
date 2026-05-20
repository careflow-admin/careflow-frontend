import type { Medico } from './medico';
import type { Usuario } from './usuario';

export interface HistorialClinico {
  id?: number;
  id_historial?: number;
  paciente_id?: number;
  id_paciente?: number;
  medico_id?: number;
  id_medico?: number;
  fecha?: string;
  motivo?: string | null;
  sintomas?: string | null;
  diagnostico?: string | null;
  observaciones?: string | null;
  tratamiento?: string | null;
  ultima_actualizacion?: string;
  notas?: string | null;
  paciente?: Usuario;
  medico?: Medico;
}

export interface HistorialClinicoCreatePayload {
  id_paciente: number;
  id_medico: number;
  fecha?: string;
  motivo?: string | null;
  sintomas: string;
  diagnostico?: string | null;
  observaciones: string;
  tratamiento: string;
  notas?: string | null;
}

export interface HistorialClinicoUpdatePayload {
  fecha?: string;
  motivo?: string | null;
  sintomas?: string | null;
  diagnostico?: string | null;
  observaciones?: string | null;
  tratamiento?: string | null;
  notas?: string | null;
}
