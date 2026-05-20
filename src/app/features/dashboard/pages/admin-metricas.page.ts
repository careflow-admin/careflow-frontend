import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { CitaService } from '../../../core/services/cita.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { MedicamentoService } from '../../../core/services/medicamento.service';
import { RecetaMedicaService } from '../../../core/services/receta-medica.service';
import type { Cita, CitaEstado } from '../../../core/interfaces/cita';
import type { Usuario, UserRole } from '../../../core/interfaces/usuario';
import type { HistorialClinico } from '../../../core/interfaces/historial-clinico';
import type { Medicamento } from '../../../core/interfaces/medicamento';
import type { RecetaMedica } from '../../../core/interfaces/receta-medica';

type KpiCard = {
  label: string;
  value: string;
  delta: string;
  trend: 'up' | 'down';
  helper: string;
};

type ActivityItem = {
  label: string;
  value: string;
  detail: string;
};

type CapacityItem = {
  label: string;
  value: number;
  description: string;
};

type TopMedicamento = {
  nombre: string;
  total: number;
  porcentaje: string;
  porcentajeValor: number;
};

@Component({
  selector: 'cf-admin-metricas',
  imports: [],
  templateUrl: './admin-metricas.page.html',
  styleUrl: './admin-metricas.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminMetricasPageComponent {
  private readonly citaService = inject(CitaService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly historialClinicoService = inject(HistorialClinicoService);
  private readonly medicamentoService = inject(MedicamentoService);
  private readonly recetaMedicaService = inject(RecetaMedicaService);

  private readonly citasRequest = signal<number>(0);
  private readonly usuariosRequest = signal<number>(0);
  private readonly historialesRequest = signal<number>(0);
  private readonly recetasRequest = signal<number>(0);
  private readonly medicamentosRequest = signal<number>(0);

  protected readonly citasResource = rxResource<Cita[] | null, number>({
    params: () => this.citasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.getAll() : of(null))
  });

  protected readonly usuariosResource = rxResource<Usuario[] | null, number>({
    params: () => this.usuariosRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.usuarioService.getAll() : of(null))
  });

  protected readonly historialesResource = rxResource<HistorialClinico[] | null, number>({
    params: () => this.historialesRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.historialClinicoService.getAll() : of(null))
  });

  protected readonly recetasResource = rxResource<RecetaMedica[] | null, number>({
    params: () => this.recetasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.recetaMedicaService.getAll() : of(null))
  });

  protected readonly medicamentosResource = rxResource<Medicamento[] | null, number>({
    params: () => this.medicamentosRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.medicamentoService.getAll() : of(null))
  });

  protected readonly isLoading = computed(
    () =>
      this.citasResource.isLoading() ||
      this.usuariosResource.isLoading() ||
      this.historialesResource.isLoading() ||
      this.recetasResource.isLoading() ||
      this.medicamentosResource.isLoading()
  );

  protected readonly citas = computed(() => this.citasResource.value() ?? []);
  protected readonly usuarios = computed(() => this.usuariosResource.value() ?? []);
  protected readonly historiales = computed(() => this.historialesResource.value() ?? []);
  protected readonly recetas = computed(() => this.recetasResource.value() ?? []);
  protected readonly medicamentos = computed(() => this.medicamentosResource.value() ?? []);

  protected readonly totalCitas = computed(() => this.citas().length);
  protected readonly totalUsuarios = computed(() => this.usuarios().length);
  protected readonly totalHistoriales = computed(() => this.historiales().length);
  protected readonly totalRecetas = computed(() => this.recetas().length);
  protected readonly totalMedicamentos = computed(() => this.medicamentos().length);
  protected readonly totalPacientes = computed(() => this.countUsuariosByRole('paciente'));
  protected readonly totalMedicos = computed(() => this.countUsuariosByRole('medico'));
  protected readonly totalAdmins = computed(() => this.countUsuariosByRole('admin'));

  protected readonly citasConfirmadas = computed(() => this.countCitasByEstado('confirmada'));
  protected readonly citasPendientes = computed(() => this.countCitasByEstado('pendiente'));
  protected readonly citasCanceladas = computed(() => this.countCitasByEstado('cancelada'));
  protected readonly citasRechazadas = computed(() => this.countCitasByEstado('rechazada'));

  protected readonly kpis = computed<KpiCard[]>(() => {
    const totalCitas = this.totalCitas();
    const confirmadas = this.citasConfirmadas();
    const pendientes = this.citasPendientes();
    const canceladas = this.citasCanceladas();
    const rechazadas = this.citasRechazadas();
    const noCompletadas = canceladas + rechazadas;
    const totalHistoriales = this.totalHistoriales();
    const totalRecetas = this.totalRecetas();
    const totalMedicamentos = this.totalMedicamentos();
    const recetasPromedio = totalHistoriales ? this.roundToOne(totalRecetas / totalHistoriales) : '0';

    const confirmadasPct = this.formatPercent(confirmadas, totalCitas);
    const pendientesPct = this.formatPercent(pendientes, totalCitas);
    const noCompletadasPct = this.formatPercent(noCompletadas, totalCitas);

    return [
      {
        label: 'Citas totales',
        value: this.formatCount(totalCitas),
        delta: `${confirmadasPct} confirmadas`,
        trend: confirmadas >= noCompletadas ? 'up' : 'down',
        helper: 'Estado general del servicio'
      },
      {
        label: 'Historiales clinicos',
        value: this.formatCount(totalHistoriales),
        delta: `${recetasPromedio} recetas por historial`,
        trend: totalHistoriales > 0 ? 'up' : 'down',
        helper: 'Seguimiento clinico registrado'
      },
      {
        label: 'Recetas emitidas',
        value: this.formatCount(totalRecetas),
        delta: `${this.formatCount(totalMedicamentos)} medicamentos activos`,
        trend: totalRecetas > 0 ? 'up' : 'down',
        helper: 'Prescripciones generadas'
      },
      {
        label: 'Citas pendientes',
        value: this.formatCount(pendientes),
        delta: `${pendientesPct} del total`,
        trend: pendientes === 0 ? 'up' : 'down',
        helper: 'Por confirmar con pacientes'
      },
      {
        label: 'No completadas',
        value: this.formatCount(noCompletadas),
        delta: `${noCompletadasPct} del total`,
        trend: noCompletadasPct === '0%' ? 'up' : 'down',
        helper: 'Canceladas o rechazadas'
      },
      {
        label: 'Medicamentos activos',
        value: this.formatCount(totalMedicamentos),
        delta: `${this.formatPercent(totalMedicamentos, totalRecetas)} con recetas`,
        trend: totalMedicamentos > 0 ? 'up' : 'down',
        helper: 'Catalogo disponible'
      }
    ];
  });

  protected readonly activity = computed<ActivityItem[]>(() => {
    const totalUsuarios = this.totalUsuarios();
    const totalPacientes = this.totalPacientes();
    const totalMedicos = this.totalMedicos();
    const totalAdmins = this.totalAdmins();

    return [
      {
        label: 'Pacientes registrados',
        value: this.formatCount(totalPacientes),
        detail: `${this.formatPercent(totalPacientes, totalUsuarios)} del total`
      },
      {
        label: 'Medicos registrados',
        value: this.formatCount(totalMedicos),
        detail: `${this.formatPercent(totalMedicos, totalUsuarios)} del total`
      },
      {
        label: 'Administradores',
        value: this.formatCount(totalAdmins),
        detail: `${this.formatPercent(totalAdmins, totalUsuarios)} del total`
      }
    ];
  });

  protected readonly capacity = computed<CapacityItem[]>(() => {
    const totalCitas = this.totalCitas();
    const confirmadas = this.citasConfirmadas();
    const pendientes = this.citasPendientes();
    const canceladas = this.citasCanceladas();
    const rechazadas = this.citasRechazadas();

    return [
      {
        label: 'Confirmadas',
        value: this.percent(confirmadas, totalCitas),
        description: `${this.formatCount(confirmadas)} citas confirmadas`
      },
      {
        label: 'Pendientes',
        value: this.percent(pendientes, totalCitas),
        description: `${this.formatCount(pendientes)} citas por confirmar`
      },
      {
        label: 'Canceladas',
        value: this.percent(canceladas, totalCitas),
        description: `${this.formatCount(canceladas)} citas canceladas`
      },
      {
        label: 'Rechazadas',
        value: this.percent(rechazadas, totalCitas),
        description: `${this.formatCount(rechazadas)} citas rechazadas`
      }
    ];
  });

  protected readonly topMedicamentos = computed<TopMedicamento[]>(() => {
    const recetas = this.recetas();
    const totalRecetas = recetas.length;
    if (!totalRecetas) {
      return [];
    }

    const catalog = this.buildMedicamentoCatalog(this.medicamentos());
    const counts = new Map<number, number>();

    for (const receta of recetas) {
      const medicamentoId = this.resolveRecetaMedicamentoId(receta);
      if (!medicamentoId) {
        continue;
      }

      counts.set(medicamentoId, (counts.get(medicamentoId) ?? 0) + 1);
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([medicamentoId, total]) => ({
        nombre: catalog.get(medicamentoId)?.nombre ?? `Medicamento #${medicamentoId}`,
        total,
        porcentaje: this.formatPercent(total, totalRecetas),
        porcentajeValor: this.percent(total, totalRecetas)
      }));
  });

  protected readonly insights = computed<string[]>(() => {
    const insights: string[] = [];
    const totalCitas = this.totalCitas();
    const totalUsuarios = this.totalUsuarios();
    const pendientes = this.citasPendientes();
    const canceladas = this.citasCanceladas();
    const rechazadas = this.citasRechazadas();
    const totalMedicos = this.totalMedicos();
    const totalHistoriales = this.totalHistoriales();
    const totalRecetas = this.totalRecetas();
    const totalMedicamentos = this.totalMedicamentos();
    const topMedicamentos = this.topMedicamentos();

    if (totalCitas === 0) {
      insights.push('Aun no hay citas registradas para calcular indicadores.');
    } else {
      const noCompletadas = canceladas + rechazadas;
      const cancelRate = this.percent(noCompletadas, totalCitas);

      insights.push(`Cancelaciones y rechazos representan ${cancelRate}% de las citas.`);

      if (pendientes > 0) {
        insights.push(`Hay ${pendientes} citas pendientes por confirmar.`);
      }

      if (totalMedicos > 0) {
        const promedio = this.roundToOne(totalCitas / totalMedicos);
        insights.push(`Promedio de ${promedio} citas por medico registrado.`);
      }
    }

    if (totalUsuarios === 0) {
      insights.push('No hay usuarios registrados todavia.');
    }

    if (totalHistoriales > 0) {
      const promedioRecetas = this.roundToOne(totalRecetas / totalHistoriales);
      insights.push(`Promedio de ${promedioRecetas} recetas por historial clinico.`);
    }

    if (topMedicamentos.length) {
      const top = topMedicamentos[0];
      insights.push(`Medicamento mas recetado: ${top.nombre} (${top.total} recetas).`);
    }

    if (totalMedicamentos === 0) {
      insights.push('No hay medicamentos cargados en el catalogo.');
    }

    return insights.length ? insights : ['No hay informacion suficiente para generar insights.'];
  });

  protected readonly errorMessage = computed(() => {
    const error =
      this.citasResource.error() ??
      this.usuariosResource.error() ??
      this.historialesResource.error() ??
      this.recetasResource.error() ??
      this.medicamentosResource.error();
    return error ? this.getErrorMessage(error) : null;
  });

  private readonly initEffect = effect(() => {
    this.citasRequest.set(Date.now());
    this.usuariosRequest.set(Date.now());
    this.historialesRequest.set(Date.now());
    this.recetasRequest.set(Date.now());
    this.medicamentosRequest.set(Date.now());
  });

  private countUsuariosByRole(role: UserRole): number {
    return this.usuarios().filter((usuario) => usuario.rol === role).length;
  }

  private countCitasByEstado(estado: CitaEstado): number {
    return this.citas().filter((cita) => cita.estado === estado).length;
  }

  private buildMedicamentoCatalog(medicamentos: Medicamento[]): Map<number, Medicamento> {
    const catalog = new Map<number, Medicamento>();
    for (const medicamento of medicamentos) {
      const id = this.resolveMedicamentoId(medicamento);
      if (id) {
        catalog.set(id, medicamento);
      }
    }
    return catalog;
  }

  private resolveMedicamentoId(medicamento: Medicamento): number | null {
    return medicamento.id ?? medicamento.id_medicamento ?? null;
  }

  private resolveRecetaMedicamentoId(receta: RecetaMedica): number | null {
    return receta.id_medicamento ?? receta.medicamento_id ?? null;
  }

  private percent(part: number, total: number): number {
    if (!total) {
      return 0;
    }
    return Math.round((part / total) * 100);
  }

  private formatPercent(part: number, total: number): string {
    return `${this.percent(part, total)}%`;
  }

  private formatCount(value: number): string {
    return value.toString();
  }

  private roundToOne(value: number): string {
    return (Math.round(value * 10) / 10).toString();
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail =
        (error.error as { detail?: string; message?: string })?.detail ??
        (error.error as { detail?: string; message?: string })?.message;

      return detail || error.message || 'No pudimos cargar las metricas.';
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No pudimos cargar las metricas.';
  }
}
