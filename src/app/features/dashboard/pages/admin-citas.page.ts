import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { CitaService } from '../../../core/services/cita.service';
import type { Cita } from '../../../core/interfaces/cita';

@Component({
  selector: 'cf-admin-citas',
  imports: [],
  templateUrl: './admin-citas.page.html',
  styleUrl: './admin-citas.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminCitasPageComponent {
  private readonly citaService = inject(CitaService);

  protected readonly filterDate = signal('');

  private readonly citasRequest = signal<number>(0);

  protected readonly citasResource = rxResource<Cita[] | null, number>({
    params: () => this.citasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.getAll() : of(null))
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

  private readonly citaPageSize = 6;
  protected readonly citaPage = signal(1);

  protected readonly citaTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredCitas().length / this.citaPageSize))
  );

  protected readonly pagedCitas = computed(() => {
    const start = (this.citaPage() - 1) * this.citaPageSize;
    return this.filteredCitas().slice(start, start + this.citaPageSize);
  });

  private readonly initEffect = effect(() => {
    this.citasRequest.set(Date.now());
  });

  protected onFilterDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterDate.set(value);
    this.citaPage.set(1);
  }

  protected previousCitaPage(): void {
    this.citaPage.update((page) => Math.max(1, page - 1));
  }

  protected nextCitaPage(): void {
    this.citaPage.update((page) => Math.min(this.citaTotalPages(), page + 1));
  }

  protected trackCita(_: number, cita: Cita): number {
    return cita.id ?? cita.id_cita ?? 0;
  }
}
