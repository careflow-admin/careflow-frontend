import type { Medico } from './medico';
import type { Usuario } from './usuario';

export type CitaEstado = 'pendiente' | 'confirmada' | 'cancelada' | 'rechazada';

export interface Cita {
  id?: number;
  id_cita?: number;
  paciente_id: number;
  id_paciente?: number;
  medico_id: number;
  id_medico?: number;
  fecha: string;
  hora: string;
  estado: CitaEstado;
  motivo?: string | null;
  medico?: Medico;
  paciente?: Usuario;
}

export interface CitaCreatePayload {
  id_paciente: number;
  id_medico: number;
  fecha: string;
  hora: string;
  estado?: CitaEstado | null;
}

export interface CitaUpdatePayload {
  estado?: CitaEstado;
  fecha?: string;
  hora?: string;
  medico_id?: number;
  motivo?: string | null;
}
