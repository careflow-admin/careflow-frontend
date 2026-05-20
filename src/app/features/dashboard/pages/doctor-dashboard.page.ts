import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { CitaService } from '../../../core/services/cita.service';
import { CurrentUserService } from '../../../core/services/current-user.service';
import type { Cita, CitaEstado } from '../../../core/interfaces/cita';
import type { Usuario } from '../../../core/interfaces/usuario';

@Component({
  selector: 'cf-doctor-dashboard',
  templateUrl: './doctor-dashboard.page.html',
  styleUrl: './doctor-dashboard.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DoctorDashboardPageComponent {
  private readonly citaService = inject(CitaService);
  private readonly currentUser = inject(CurrentUserService);

  protected readonly filterDate = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly pendingActionId = signal<number | null>(null);

  private readonly medicoId = computed(() => this.resolveMedicoId(this.currentUser.getCurrentUser()));
  private readonly citasRequest = signal<{ medicoId: number; nonce: number } | null>(null);
  private readonly updateRequest = signal<{ id: number; estado: CitaEstado } | null>(null);

  protected readonly citasResource = rxResource<
    Cita[] | null,
    { medicoId: number; nonce: number } | null
  >({
    params: () => this.citasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.getByMedico(params.medicoId) : of(null))
  });

  protected readonly updateResource = rxResource<Cita | null, { id: number; estado: CitaEstado } | null>({
    params: () => this.updateRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? this.citaService.update(params.id, { estado: params.estado }) : of(null)
  });

  protected readonly isLoadingCitas = this.citasResource.isLoading;
  protected readonly citas = computed(() => this.citasResource.value() ?? []);

  protected readonly filteredCitas = computed(() => {
    const dateFilter = this.filterDate();
    if (!dateFilter) {
      return this.citas();
    }

    return this.citas().filter((cita) => cita.fecha.startsWith(dateFilter));
  });

  protected readonly totalCitas = computed(() => this.filteredCitas().length);
  protected readonly pendingCitas = computed(
    () => this.filteredCitas().filter((cita) => cita.estado === 'pendiente').length
  );
  protected readonly confirmedCitas = computed(
    () => this.filteredCitas().filter((cita) => cita.estado === 'confirmada').length
  );
  protected readonly rejectedCitas = computed(
    () => this.filteredCitas().filter((cita) => cita.estado === 'rechazada').length
  );

  protected readonly pageSize = 6;
  protected readonly currentPage = signal(1);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredCitas().length / this.pageSize))
  );
  protected readonly pagedCitas = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredCitas().slice(start, start + this.pageSize);
  });

  private readonly initEffect = effect(() => {
    const medicoId = this.medicoId();
    if (medicoId) {
      this.citasRequest.set({ medicoId, nonce: Date.now() });
    }
  });

  private readonly updateEffect = effect(() => {
    const status = this.updateResource.status();
    if (status === 'error') {
      this.errorMessage.set(this.getErrorMessage(this.updateResource.error()));
      this.pendingActionId.set(null);
      this.updateRequest.set(null);
      return;
    }

    if (status === 'resolved' && this.updateResource.hasValue()) {
      if (!this.updateRequest()) {
        return;
      }

      this.successMessage.set('Cita actualizada.');
      this.pendingActionId.set(null);
      this.updateRequest.set(null);
      this.refreshCitas();
    }
  });

  protected onFilterDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterDate.set(value);
    this.currentPage.set(1);
  }

  protected confirmarCita(cita: Cita): void {
    const citaId = this.resolveCitaId(cita);
    if (!citaId) {
      return;
    }

    if (this.pendingActionId() === citaId || this.updateResource.isLoading()) {
      return;
    }

    this.pendingActionId.set(citaId);
    this.updateRequest.set({ id: citaId, estado: 'confirmada' });
  }

  protected rechazarCita(cita: Cita): void {
    const citaId = this.resolveCitaId(cita);
    if (!citaId) {
      return;
    }

    if (this.pendingActionId() === citaId || this.updateResource.isLoading()) {
      return;
    }

    this.pendingActionId.set(citaId);
    this.updateRequest.set({ id: citaId, estado: 'rechazada' });
  }

  protected previousPage(): void {
    this.currentPage.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.currentPage.update((page) => Math.min(this.totalPages(), page + 1));
  }

  protected trackCita(_: number, cita: Cita): number {
    return this.resolveCitaId(cita) ?? 0;
  }

  private refreshCitas(): void {
    const current = this.citasRequest();
    if (current) {
      this.citasRequest.set({ medicoId: current.medicoId, nonce: Date.now() });
    }
  }

  private resolveMedicoId(user: Usuario | null): number | null {
    if (!user) {
      return null;
    }
    return user.id_medico ?? null;
  }

  private resolveCitaId(cita: Cita): number | null {
    return cita.id ?? cita.id_cita ?? null;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail =
        (error.error as { detail?: string; message?: string })?.detail ??
        (error.error as { detail?: string; message?: string })?.message;

      return detail || error.message || 'No pudimos completar la solicitud.';
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No pudimos completar la solicitud.';
  }
}
