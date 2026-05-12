import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { CitaService } from '../../../core/services/cita.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import type { Cita, CitaEstado } from '../../../core/interfaces/cita';
import type { Usuario, UserRole } from '../../../core/interfaces/usuario';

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

  private readonly citasRequest = signal<number>(0);
  private readonly usuariosRequest = signal<number>(0);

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

  protected readonly isLoading = computed(
    () => this.citasResource.isLoading() || this.usuariosResource.isLoading()
  );

  protected readonly citas = computed(() => this.citasResource.value() ?? []);
  protected readonly usuarios = computed(() => this.usuariosResource.value() ?? []);

  protected readonly totalCitas = computed(() => this.citas().length);
  protected readonly totalUsuarios = computed(() => this.usuarios().length);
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
        label: 'Usuarios registrados',
        value: this.formatCount(this.totalUsuarios()),
        delta: `${this.totalMedicos()} medicos · ${this.totalPacientes()} pacientes`,
        trend: this.totalUsuarios() > 0 ? 'up' : 'down',
        helper: 'Cuentas con acceso activo'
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

  protected readonly insights = computed<string[]>(() => {
    const insights: string[] = [];
    const totalCitas = this.totalCitas();
    const totalUsuarios = this.totalUsuarios();
    const pendientes = this.citasPendientes();
    const canceladas = this.citasCanceladas();
    const rechazadas = this.citasRechazadas();
    const totalMedicos = this.totalMedicos();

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

    return insights.length ? insights : ['No hay informacion suficiente para generar insights.'];
  });

  protected readonly errorMessage = computed(() => {
    const error = this.citasResource.error() ?? this.usuariosResource.error();
    return error ? this.getErrorMessage(error) : null;
  });

  private readonly initEffect = effect(() => {
    this.citasRequest.set(Date.now());
    this.usuariosRequest.set(Date.now());
  });

  private countUsuariosByRole(role: UserRole): number {
    return this.usuarios().filter((usuario) => usuario.rol === role).length;
  }

  private countCitasByEstado(estado: CitaEstado): number {
    return this.citas().filter((cita) => cita.estado === estado).length;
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
