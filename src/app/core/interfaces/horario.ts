export interface HorarioDisponibilidad {
  id_medico?: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  id_horario?: number;
}

export interface HorarioSlot {
  fecha: string;
  hora: string;
}
