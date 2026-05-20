export interface Medicamento {
  id?: number;
  id_medicamento?: number;
  id_tipo_medicamento?: number;
  tipo_medicamento?: string | null;
  nombre: string;
  descripcion?: string | null;
  dosis_recomendada?: string | null;
  contraindicaciones?: string | null;
  presentacion?: string | null;
  concentracion?: string | null;
}

export interface MedicamentoCreatePayload {
  nombre: string;
  descripcion?: string | null;
  id_tipo_medicamento: number;
  dosis_recomendada?: string | null;
  contraindicaciones?: string | null;
  presentacion?: string | null;
  concentracion?: string | null;
}

export interface MedicamentoUpdatePayload {
  nombre?: string;
  descripcion?: string | null;
  id_tipo_medicamento?: number;
  dosis_recomendada?: string | null;
  contraindicaciones?: string | null;
  presentacion?: string | null;
  concentracion?: string | null;
}
