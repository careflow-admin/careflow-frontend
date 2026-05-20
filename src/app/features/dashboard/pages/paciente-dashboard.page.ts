import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map, of } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { CitaService } from '../../../core/services/cita.service';
import { EspecialidadService } from '../../../core/services/especialidad.service';
import { HorarioService } from '../../../core/services/horario.service';
import { MedicoService } from '../../../core/services/medico.service';
import { CurrentUserService } from '../../../core/services/current-user.service';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { MedicamentoService } from '../../../core/services/medicamento.service';
import { RecetaMedicaService } from '../../../core/services/receta-medica.service';
import type { Cita, CitaCreatePayload, CitaEstado } from '../../../core/interfaces/cita';
import type { Especialidad } from '../../../core/interfaces/especialidad';
import type { HorarioDisponibilidad } from '../../../core/interfaces/horario';
import type { Medico } from '../../../core/interfaces/medico';
import type { Usuario } from '../../../core/interfaces/usuario';
import type { HistorialClinico } from '../../../core/interfaces/historial-clinico';
import type { Medicamento } from '../../../core/interfaces/medicamento';
import type { RecetaMedica } from '../../../core/interfaces/receta-medica';

@Component({
  selector: 'cf-paciente-dashboard',
  imports: [ReactiveFormsModule],
  templateUrl: './paciente-dashboard.page.html',
  styleUrl: './paciente-dashboard.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PacienteDashboardPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly citaService = inject(CitaService);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly horarioService = inject(HorarioService);
  private readonly medicoService = inject(MedicoService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly historialClinicoService = inject(HistorialClinicoService);
  private readonly medicamentoService = inject(MedicamentoService);
  private readonly recetaMedicaService = inject(RecetaMedicaService);

  protected readonly showForm = signal(false);
  protected readonly filterDate = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly pendingActionId = signal<number | null>(null);
  protected readonly selectedDate = signal('');
  protected readonly selectedEspecialidadId = signal<number | null>(null);
  protected readonly selectedMedicoId = signal<number | null>(null);
  protected readonly selectedFecha = signal<string | null>(null);
  protected readonly selectedHistorialId = signal<number | null>(null);
  protected readonly canSelectMedico = computed(() => this.selectedEspecialidadId() !== null);
  protected readonly canSelectFecha = computed(() => this.selectedMedicoId() !== null);
  protected readonly canSelectHora = computed(() => this.selectedFecha() !== null);
  protected readonly dayLabels = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

  private readonly slotMinutes = 30;
  private readonly dayIndex: Record<string, number> = {
    domingo: 0,
    lunes: 1,
    martes: 2,
    miercoles: 3,
    jueves: 4,
    viernes: 5,
    sabado: 6
  };

  protected readonly citaForm = this.fb.group({
    especialidad: ['', Validators.required],
    medico_id: [null as number | null, Validators.required],
    fecha: ['', Validators.required],
    hora: ['', Validators.required],
    motivo: ['']
  });

  private readonly userId = computed(() => this.resolveUserId(this.currentUser.getCurrentUser()));
  private readonly citasRequest = signal<{ userId: number; nonce: number } | null>(null);
  private readonly catalogRequest = signal(false);
  private readonly disponibilidadRequest = signal<number | null>(null);
  private readonly createRequest = signal<CitaCreatePayload | null>(null);
  private readonly createHandled = signal(false);
  private readonly updateRequest = signal<{ id: number; estado: CitaEstado } | null>(null);
  private readonly historialesRequest = signal<{ pacienteId: number; nonce: number } | null>(null);
  private readonly recetasRequest = signal<{ historialId: number; nonce: number } | null>(null);
  private readonly medicamentosRequest = signal(false);

  protected readonly citasResource = rxResource<
    Cita[] | null,
    { userId: number; nonce: number } | null
  >({
    params: () => this.citasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.getByPaciente(params.userId) : of(null))
  });

  protected readonly especialidadesResource = rxResource<Especialidad[] | null, boolean>({
    params: () => this.catalogRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.especialidadService.getAll() : of(null))
  });

  protected readonly medicosResource = rxResource<Medico[] | null, boolean>({
    params: () => this.catalogRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params
        ? this.medicoService.getAll().pipe(map((medicos) => medicos.map((medico) => this.normalizeMedico(medico))))
        : of([])
  });

  protected readonly disponibilidadResource = rxResource<HorarioDisponibilidad[] | null, number | null>({
    params: () => this.disponibilidadRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.horarioService.getDisponibilidad(params) : of([]))
  });

  protected readonly createResource = rxResource<Cita | null, CitaCreatePayload | null>({
    params: () => this.createRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.create(params) : of(null))
  });

  protected readonly updateResource = rxResource<Cita | null, { id: number; estado: CitaEstado } | null>({
    params: () => this.updateRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? this.citaService.update(params.id, { estado: params.estado }) : of(null)
  });

  protected readonly historialesResource = rxResource<
    HistorialClinico[] | null,
    { pacienteId: number; nonce: number } | null
  >({
    params: () => this.historialesRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? this.historialClinicoService.getAll({ pacienteId: params.pacienteId }) : of(null)
  });

  protected readonly recetasResource = rxResource<
    RecetaMedica[] | null,
    { historialId: number; nonce: number } | null
  >({
    params: () => this.recetasRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? this.recetaMedicaService.getAll({ historialId: params.historialId }) : of(null)
  });

  protected readonly medicamentosResource = rxResource<Medicamento[] | null, boolean>({
    params: () => this.medicamentosRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.medicamentoService.getAll() : of(null))
  });

  protected readonly isLoadingCitas = this.citasResource.isLoading;
  protected readonly isLoadingCatalog = computed(
    () => this.especialidadesResource.isLoading() || this.medicosResource.isLoading()
  );
  protected readonly isLoadingDisponibilidad = this.disponibilidadResource.isLoading;
  protected readonly isCreating = this.createResource.isLoading;
  protected readonly isLoadingHistoriales = this.historialesResource.isLoading;
  protected readonly isLoadingRecetas = this.recetasResource.isLoading;
  protected readonly isLoadingMedicamentos = this.medicamentosResource.isLoading;

  protected readonly citas = computed(() => this.citasResource.value() ?? []);
  protected readonly especialidades = computed(() => this.especialidadesResource.value() ?? []);
  protected readonly medicos = computed(() => this.medicosResource.value() ?? []);
  protected readonly disponibilidad = computed(() => this.disponibilidadResource.value() ?? []);
  protected readonly historiales = computed(() => this.sortHistoriales(this.historialesResource.value() ?? []));
  protected readonly recetas = computed(() => this.recetasResource.value() ?? []);
  protected readonly medicamentos = computed(() => this.medicamentosResource.value() ?? []);
  protected readonly selectedHistorial = computed(() => this.findSelectedHistorial());
  protected readonly medicamentoCatalog = computed(() => this.buildMedicamentoCatalog(this.medicamentos()));
  protected readonly historialErrorMessage = computed(() => {
    const error =
      this.historialesResource.error() ??
      this.recetasResource.error() ??
      this.medicamentosResource.error();

    return error ? this.getErrorMessage(error) : null;
  });

  protected readonly filteredMedicos = computed(() => {
    const selectedId = this.selectedEspecialidadId();
    if (selectedId === null) {
      return [];
    }

    console.log('Filtering medicos for especialidad_id:', selectedId);
    console.log('All medicos:', this.medicos());
    return this.medicos().filter((medico) => this.resolveMedicoEspecialidadId(medico) === selectedId);
  });

  protected readonly availableDates = computed(() => this.buildAvailableDates(this.disponibilidad()));
  protected readonly calendarDays = computed(() =>
    this.buildCalendarDays(this.availableDates(), this.selectedDate(), this.canSelectFecha())
  );

  protected readonly availableHours = computed(() =>
    this.buildAvailableHours(this.selectedDate(), this.disponibilidad())
  );

  protected readonly filteredCitas = computed(() => {
    const dateFilter = this.filterDate();
    if (!dateFilter) {
      return this.citas();
    }

    return this.citas().filter((cita) => cita.fecha.startsWith(dateFilter));
  });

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
    const userId = this.userId();
    if (userId) {
      this.citasRequest.set({ userId, nonce: Date.now() });
    }
  });

  private readonly historialInitEffect = effect(() => {
    const userId = this.userId();
    if (userId) {
      this.historialesRequest.set({ pacienteId: userId, nonce: Date.now() });
      this.medicamentosRequest.set(true);
    }
  });

  private readonly selectedHistorialEffect = effect(() => {
    const items = this.historiales();
    const currentId = this.selectedHistorialId();

    if (!items.length) {
      this.selectedHistorialId.set(null);
      return;
    }

    const isValid = currentId !== null && items.some((item) => this.resolveHistorialId(item) === currentId);
    if (!isValid) {
      const nextId = this.resolveHistorialId(items[0]);
      if (nextId) {
        this.selectedHistorialId.set(nextId);
      }
    }
  });

  private readonly recetasEffect = effect(() => {
    const historialId = this.selectedHistorialId();
    if (historialId) {
      this.recetasRequest.set({ historialId, nonce: Date.now() });
    }
  });

  private readonly createEffect = effect(() => {
    const status = this.createResource.status();
    if (status === 'error') {
      this.errorMessage.set(this.getErrorMessage(this.createResource.error()));
      return;
    }

    if (status === 'resolved' && this.createResource.hasValue() && !this.createHandled()) {
      const response = this.createResource.value();
      if (response) {
        this.createHandled.set(true);
        this.successMessage.set('Cita creada correctamente.');
        this.citaForm.reset();
        this.selectedDate.set('');
        this.showForm.set(false);
        this.refreshCitas();
      }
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

  protected toggleForm(): void {
    const nextState = !this.showForm();
    this.showForm.set(nextState);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (nextState) {
      this.catalogRequest.set(true);
    }
  }

  protected onEspecialidadChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const selectedId = value ? Number(value) : null;
    this.selectedEspecialidadId.set(Number.isFinite(selectedId ?? NaN) ? selectedId : null);
    this.selectedMedicoId.set(null);
    this.selectedFecha.set(null);
    this.citaForm.patchValue({ especialidad: value, medico_id: null, fecha: '', hora: '' });
    this.disponibilidadRequest.set(null);
    this.selectedDate.set('');
  }

  protected onMedicoChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (!value) {
      this.disponibilidadRequest.set(null);
      this.selectedDate.set('');
      this.selectedMedicoId.set(null);
      this.selectedFecha.set(null);
      return;
    }

    this.selectedMedicoId.set(value);
    this.selectedFecha.set(null);
    this.disponibilidadRequest.set(value);
    this.selectedDate.set('');
    this.citaForm.patchValue({ fecha: '', hora: '' });
  }

  protected selectDate(value: string): void {
    if (!value || !this.canSelectFecha()) {
      return;
    }

    this.selectedDate.set(value);
    this.selectedFecha.set(value);
    this.citaForm.patchValue({ fecha: value, hora: '' });
  }

  protected onFilterDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterDate.set(value);
    this.currentPage.set(1);
  }

  protected createCita(): void {
    this.citaForm.markAllAsTouched();
    if (this.citaForm.invalid) {
      return;
    }

    const userId = this.userId();
    if (!userId) {
      this.errorMessage.set('No pudimos identificar tu usuario.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue = this.citaForm.getRawValue();
    const medicoId = Number(formValue.medico_id);

    this.createHandled.set(false);
    this.createRequest.set({
      id_paciente: userId,
      id_medico: medicoId,
      fecha: formValue.fecha ?? '',
      hora: formValue.hora ?? ''
    });
  }

  protected cancelarCita(cita: Cita): void {
    const citaId = this.resolveCitaId(cita);
    if (!citaId) {
      return;
    }

    if (this.pendingActionId() === citaId || this.updateResource.isLoading()) {
      return;
    }

    this.pendingActionId.set(citaId);
    this.updateRequest.set({ id: citaId, estado: 'cancelada' });
  }

  protected previousPage(): void {
    this.currentPage.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.currentPage.update((page) => Math.min(this.totalPages(), page + 1));
  }

  protected canCancel(cita: Cita): boolean {
    return cita.estado === 'pendiente';
  }

  protected getMedicoName(cita: Cita): string {
    if (cita.medico?.data?.nombre) {
      return cita.medico.data.nombre;
    }

    const medicoId = this.resolveCitaMedicoId(cita);
    if (!medicoId) {
      return 'Medico no definido';
    }

    const medico = this.medicos().find((item) => this.resolveMedicoId(item) === medicoId);
    return medico?.data?.nombre ?? `Medico #${medicoId}`;
  }

  protected trackCita(_: number, cita: Cita): number {
    return this.resolveCitaId(cita) ?? 0;
  }

  protected selectHistorial(historial: HistorialClinico): void {
    const id = this.resolveHistorialId(historial);
    if (id) {
      this.selectedHistorialId.set(id);
    }
  }

  protected trackHistorial(_: number, historial: HistorialClinico): number {
    return this.resolveHistorialId(historial) ?? 0;
  }

  protected trackReceta(_: number, receta: RecetaMedica): number {
    return this.resolveRecetaId(receta) ?? 0;
  }

  protected getHistorialTitle(historial: HistorialClinico): string {
    const diagnostico = historial.diagnostico?.trim();
    if (diagnostico) {
      return diagnostico;
    }

    const motivo = historial.motivo?.trim();
    if (motivo) {
      return motivo;
    }

    return 'Consulta clinica';
  }

  protected getHistorialFecha(historial: HistorialClinico): string {
    return this.resolveHistorialFecha(historial);
  }

  protected getHistorialMedico(historial: HistorialClinico): string {
    const nombre = historial.medico?.data?.nombre;
    if (nombre) {
      return nombre;
    }

    const medicoId = this.resolveHistorialMedicoId(historial);
    return medicoId ? `Medico #${medicoId}` : 'Medico asignado';
  }

  protected getHistorialResumen(historial: HistorialClinico): string | null {
    const notas = historial.notas?.trim();
    if (notas) {
      return notas;
    }

    const motivo = historial.motivo?.trim();
    if (motivo) {
      return motivo;
    }

    return null;
  }

  protected getMedicamentoName(receta: RecetaMedica): string {
    const fromReceta = receta.medicamento?.nombre;
    if (fromReceta) {
      return fromReceta;
    }

    const id = this.resolveRecetaMedicamentoId(receta);
    const catalog = id ? this.medicamentoCatalog().get(id) : null;
    return catalog?.nombre ?? (id ? `Medicamento #${id}` : 'Medicamento');
  }

  private refreshCitas(): void {
    const current = this.citasRequest();
    if (current) {
      this.citasRequest.set({ userId: current.userId, nonce: Date.now() });
    }
  }

  private resolveUserId(user: Usuario | null): number | null {
    if (!user) {
      return null;
    }
    return user.id ?? user.id_usuario ?? null;
  }

  private resolveCitaId(cita: Cita): number | null {
    return cita.id ?? cita.id_cita ?? null;
  }

  private resolveCitaMedicoId(cita: Cita): number | null {
    return cita.medico_id ?? null;
  }

  private resolveMedicoId(medico: Medico): number | null {
    return medico.id_usuario ?? medico.id_medico ?? null;
  }

  private resolveMedicoEspecialidadId(medico: Medico): number | null {
    const raw = medico.especialidad_id ?? medico.especialidad?.id ?? medico.especialidad?.id_especialidad ?? null;
    if (raw === null || raw === undefined) {
      return null;
    }

    const value = typeof raw === 'string' ? Number(raw) : raw;
    return Number.isFinite(value) ? value : null;
  }

  private findSelectedHistorial(): HistorialClinico | null {
    const id = this.selectedHistorialId();
    if (!id) {
      return null;
    }

    return this.historiales().find((item) => this.resolveHistorialId(item) === id) ?? null;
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

  private sortHistoriales(items: HistorialClinico[]): HistorialClinico[] {
    return [...items].sort((a, b) => this.resolveHistorialTimestamp(b) - this.resolveHistorialTimestamp(a));
  }

  private resolveHistorialId(historial: HistorialClinico): number | null {
    return historial.id ?? historial.id_historial ?? null;
  }

  private resolveHistorialMedicoId(historial: HistorialClinico): number | null {
    return historial.medico_id ?? historial.id_medico ?? null;
  }

  private resolveRecetaId(receta: RecetaMedica): number | null {
    return receta.id ?? receta.id_receta ?? null;
  }

  private resolveRecetaMedicamentoId(receta: RecetaMedica): number | null {
    return receta.id_medicamento ?? receta.medicamento_id ?? null;
  }

  private resolveMedicamentoId(medicamento: Medicamento): number | null {
    return medicamento.id ?? medicamento.id_medicamento ?? null;
  }

  private resolveHistorialFecha(historial: HistorialClinico): string {
    const raw = this.resolveHistorialRawFecha(historial);
    if (!raw) {
      return 'Sin fecha';
    }

    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      return raw;
    }

    return this.formatDate(parsed);
  }

  private resolveHistorialTimestamp(historial: HistorialClinico): number {
    const raw = this.resolveHistorialRawFecha(historial);
    if (!raw) {
      return 0;
    }

    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  private resolveHistorialRawFecha(historial: HistorialClinico): string | null {
    const raw = (historial as {
      fecha?: string;
      fecha_consulta?: string;
      created_at?: string;
      updated_at?: string;
    }).fecha;

    return (
      raw ??
      (historial as { fecha_consulta?: string }).fecha_consulta ??
      (historial as { created_at?: string }).created_at ??
      (historial as { updated_at?: string }).updated_at ??
      null
    );
  }

  private buildAvailableDates(disponibilidad: HorarioDisponibilidad[]): string[] {
    const dayIndexes = this.collectDayIndexes(disponibilidad);
    if (!dayIndexes.size) {
      return [];
    }

    const today = new Date();
    const dates: string[] = [];

    for (let offset = 0; offset < 30; offset += 1) {
      const date = new Date(today);
      date.setDate(today.getDate() + offset);
      if (dayIndexes.has(date.getDay())) {
        dates.push(this.formatDate(date));
      }
    }

    return dates;
  }

  private buildCalendarDays(availableDates: string[], selectedDate: string, enabled: boolean): Array<{
    date: string | null;
    label: string;
    isAvailable: boolean;
    isSelected: boolean;
    isDisabled: boolean;
  }> {
    const available = new Set(availableDates);
    const today = new Date();
    const startDay = (today.getDay() + 6) % 7;
    const days: Array<{
      date: string | null;
      label: string;
      isAvailable: boolean;
      isSelected: boolean;
      isDisabled: boolean;
    }> = [];

    for (let i = 0; i < startDay; i += 1) {
      days.push({ date: null, label: '', isAvailable: false, isSelected: false, isDisabled: true });
    }

    for (let offset = 0; offset < 30; offset += 1) {
      const date = new Date(today);
      date.setDate(today.getDate() + offset);
      const formatted = this.formatDate(date);
      const isAvailable = available.has(formatted);
      const isSelected = formatted === selectedDate;
      days.push({
        date: formatted,
        label: String(date.getDate()),
        isAvailable,
        isSelected,
        isDisabled: !enabled || !isAvailable
      });
    }

    return days;
  }

  private buildAvailableHours(selectedDate: string, disponibilidad: HorarioDisponibilidad[]): string[] {
    if (!selectedDate) {
      return [];
    }

    const date = this.parseDate(selectedDate);
    if (!date) {
      return [];
    }

    const day = date.getDay();
    const horarios = disponibilidad.filter((item) => this.getDayIndex(item.dia) === day);
    if (!horarios.length) {
      return [];
    }

    const minutes = new Set<number>();
    for (const horario of horarios) {
      const start = this.toMinutes(horario.hora_inicio);
      const end = this.toMinutes(horario.hora_fin);
      if (start === null || end === null || start >= end) {
        continue;
      }

      for (let value = start; value + this.slotMinutes <= end; value += this.slotMinutes) {
        minutes.add(value);
      }
    }

    return Array.from(minutes)
      .sort((a, b) => a - b)
      .map((value) => this.formatTime(value));
  }

  private collectDayIndexes(disponibilidad: HorarioDisponibilidad[]): Set<number> {
    const indexes = new Set<number>();
    for (const horario of disponibilidad) {
      const index = this.getDayIndex(horario.dia);
      if (index !== null) {
        indexes.add(index);
      }
    }
    return indexes;
  }

  private getDayIndex(day: string): number | null {
    const normalized = this.normalizeDayName(day);
    return this.dayIndex[normalized] ?? null;
  }

  private normalizeDayName(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private parseDate(value: string): Date | null {
    const parts = value.split('-').map((item) => Number(item));
    if (parts.length !== 3 || parts.some((item) => Number.isNaN(item))) {
      return null;
    }

    const [year, month, day] = parts;
    return new Date(year, month - 1, day);
  }

  private formatDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toMinutes(value: string): number | null {
    const parts = value.split(':').map((item) => Number(item));
    if (parts.length < 2 || parts.some((item) => Number.isNaN(item))) {
      return null;
    }

    const [hours, minutes] = parts;
    return hours * 60 + minutes;
  }

  private formatTime(value: number): string {
    const hours = String(Math.floor(value / 60)).padStart(2, '0');
    const minutes = String(value % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private normalizeMedico(medico: Medico): Medico {
    const data = (medico as { data?: { nombre?: string } }).data;
    return {
      ...medico
    };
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
