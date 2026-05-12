import type { Especialidad } from './especialidad';

export interface Medico {
  id_usuario?: number;
  id_medico?: number;
  especialidad_id?: number;
  especialidad?: Especialidad;
  data: MedicoData;
}

interface MedicoData {
  nombre: string;
  rol: string;
}
