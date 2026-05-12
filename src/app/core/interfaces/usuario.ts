export type UserRole = 'admin' | 'medico' | 'paciente';

export interface Usuario {
  id: number;
  id_usuario?: number;
  id_medico?: number;
  nombre: string;
  correo: string;
  rol: UserRole;
  activo?: boolean;
}
