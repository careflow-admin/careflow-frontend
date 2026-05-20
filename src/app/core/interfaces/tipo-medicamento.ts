export interface TipoMedicamento {
  id?: number;
  id_tipo_medicamento?: number;
  nombre: string;
}

export interface TipoMedicamentoCreatePayload {
  nombre: string;
}

export interface TipoMedicamentoUpdatePayload {
  nombre?: string;
}
