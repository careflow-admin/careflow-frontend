import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { CitaService } from '../../../core/services/cita.service';
import { CurrentUserService } from '../../../core/services/current-user.service';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { MedicamentoService } from '../../../core/services/medicamento.service';
import { RecetaMedicaService } from '../../../core/services/receta-medica.service';
import type { Cita } from '../../../core/interfaces/cita';
import type { Usuario } from '../../../core/interfaces/usuario';
import type {
  HistorialClinico,
  HistorialClinicoCreatePayload,
  HistorialClinicoUpdatePayload
} from '../../../core/interfaces/historial-clinico';
import type { Medicamento } from '../../../core/interfaces/medicamento';
import type { RecetaMedica, RecetaMedicaCreatePayload } from '../../../core/interfaces/receta-medica';

type HistorialMutation =
  | { mode: 'create'; payload: HistorialClinicoCreatePayload }
  | { mode: 'update'; id: number; payload: HistorialClinicoUpdatePayload };

type RecetaMutation = { mode: 'create'; payload: RecetaMedicaCreatePayload };

@Component({
  selector: 'cf-doctor-historial',
  imports: [ReactiveFormsModule],
  templateUrl: './doctor-historial.page.html',
  styleUrl: './doctor-historial.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DoctorHistorialPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly citaService = inject(CitaService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly historialClinicoService = inject(HistorialClinicoService);
  private readonly medicamentoService = inject(MedicamentoService);
  private readonly recetaMedicaService = inject(RecetaMedicaService);

  protected readonly filterDate = signal('');
  protected readonly selectedCitaId = signal<number | null>(null);
  protected readonly selectedHistorialId = signal<number | null>(null);
  protected readonly historialSuccessMessage = signal<string | null>(null);
  protected readonly recetaSuccessMessage = signal<string | null>(null);
  protected readonly historialLocalError = signal<string | null>(null);
  protected readonly recetaLocalError = signal<string | null>(null);
  protected readonly editingHistorial = signal<HistorialClinico | null>(null);
  protected readonly assignReceta = signal(false);
  protected readonly showNoRecetaModal = signal(false);
  private readonly pendingHistorialCreate = signal<HistorialClinicoCreatePayload | null>(null);

  protected readonly historialForm = this.fb.group({
    fecha: [''],
    motivo: [''],
    sintomas: ['', Validators.required],
    diagnostico: [''],
    observaciones: ['', Validators.required],
    tratamiento: ['', Validators.required],
    notas: ['']
  });

  protected readonly recetaForm = this.fb.group({
    medicamento_id: [null as number | null, Validators.required],
    dosis: [{ value: '', disabled: true }, Validators.required],
    frecuencia: [{ value: '', disabled: true }, Validators.required],
    duracion: [{ value: '', disabled: true }, Validators.required],
    indicaciones: [{ value: '', disabled: true }]
  });

  protected readonly selectedMedicamentoId = signal<number | null>(null);

  protected readonly frecuenciaOptions = [
    { value: 'Cada 4 horas', label: 'Cada 4 horas' },
    { value: 'Cada 6 horas', label: 'Cada 6 horas' },
    { value: 'Cada 8 horas', label: 'Cada 8 horas' },
    { value: 'Cada 12 horas', label: 'Cada 12 horas' },
    { value: 'Cada 24 horas', label: 'Cada 24 horas' }
  ];

  protected readonly duracionOptions = [
    { value: '3 dias', label: '3 dias' },
    { value: '5 dias', label: '5 dias' },
    { value: '7 dias', label: '7 dias' },
    { value: '10 dias', label: '10 dias' },
    { value: '14 dias', label: '14 dias' },
    { value: '30 dias', label: '30 dias' }
  ];

  protected readonly dosisOptions = [
    { value: '250 mg', label: '250 mg' },
    { value: '500 mg', label: '500 mg' },
    { value: '1 g', label: '1 g' },
    { value: '1 ml', label: '1 ml' },
    { value: '5 ml', label: '5 ml' },
    { value: '10 ml', label: '10 ml' },
    { value: '50 UI', label: '50 UI' },
    { value: '100 UI', label: '100 UI' },
    { value: '5 gotas', label: '5 gotas' },
    { value: '10 gotas', label: '10 gotas' },
    { value: '15 gotas', label: '15 gotas' },
    { value: '1 tableta', label: '1 tableta' },
    { value: '2 tabletas', label: '2 tabletas' },
    { value: '1 capsula', label: '1 capsula' },
    { value: '2 capsulas', label: '2 capsulas' },
    { value: '1 sobre', label: '1 sobre' }
  ];

  protected readonly dosisByTipo = new Map<string, { value: string; label: string }[]>([
    ['Tabletas', [
      { value: '1 tableta', label: '1 tableta' },
      { value: '2 tabletas', label: '2 tabletas' },
      { value: '250 mg', label: '250 mg' },
      { value: '500 mg', label: '500 mg' },
      { value: '1 g', label: '1 g' }
    ]],
    ['Capsulas', [
      { value: '1 capsula', label: '1 capsula' },
      { value: '2 capsulas', label: '2 capsulas' },
      { value: '250 mg', label: '250 mg' },
      { value: '500 mg', label: '500 mg' },
      { value: '1 g', label: '1 g' }
    ]],
    ['Jarabe', [
      { value: '5 ml', label: '5 ml' },
      { value: '10 ml', label: '10 ml' }
    ]],
    ['Gotas', [
      { value: '5 gotas', label: '5 gotas' },
      { value: '10 gotas', label: '10 gotas' },
      { value: '15 gotas', label: '15 gotas' }
    ]],
    ['Inyectable', [
      { value: '1 ml', label: '1 ml' },
      { value: '5 ml', label: '5 ml' },
      { value: '10 ml', label: '10 ml' },
      { value: '50 UI', label: '50 UI' },
      { value: '100 UI', label: '100 UI' }
    ]],
    ['Sobres', [
      { value: '1 sobre', label: '1 sobre' }
    ]]
  ]);

  private readonly medicoId = computed(() => this.resolveMedicoId(this.currentUser.getCurrentUser()));
  private readonly citasRequest = signal<{ medicoId: number; nonce: number } | null>(null);
  private readonly historialesRequest = signal<{ pacienteId: number; medicoId: number; nonce: number } | null>(null);
  private readonly historialMutationRequest = signal<HistorialMutation | null>(null);
  private readonly recetasRequest = signal<{ historialId: number; nonce: number } | null>(null);
  private readonly recetaMutationRequest = signal<RecetaMutation | null>(null);
  private readonly recetaDeleteRequest = signal<number | null>(null);
  private readonly medicamentosRequest = signal(false);

  protected readonly citasResource = rxResource<
    Cita[] | null,
    { medicoId: number; nonce: number } | null
  >({
    params: () => this.citasRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.citaService.getByMedico(params.medicoId) : of(null))
  });

  protected readonly historialesResource = rxResource<
    HistorialClinico[] | null,
    { pacienteId: number; medicoId: number; nonce: number } | null
  >({
    params: () => this.historialesRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params
        ? this.historialClinicoService.getAll({
            pacienteId: params.pacienteId,
            medicoId: params.medicoId
          })
        : of(null)
  });

  protected readonly historialMutationResource = rxResource<HistorialClinico | null, HistorialMutation | null>({
    params: () => this.historialMutationRequest(),
    defaultValue: null,
    stream: ({ params }) => {
      if (!params) {
        return of(null);
      }

      if (params.mode === 'create') {
        return this.historialClinicoService.create(params.payload);
      }

      return this.historialClinicoService.update(params.id, params.payload);
    }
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

  protected readonly recetaMutationResource = rxResource<RecetaMedica | null, RecetaMutation | null>({
    params: () => this.recetaMutationRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.recetaMedicaService.create(params.payload) : of(null))
  });

  protected readonly recetaDeleteResource = rxResource<void | null, number | null>({
    params: () => this.recetaDeleteRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.recetaMedicaService.remove(params) : of(null))
  });

  protected readonly medicamentosResource = rxResource<Medicamento[] | null, boolean>({
    params: () => this.medicamentosRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.medicamentoService.getAll() : of(null))
  });

  protected readonly isLoadingCitas = this.citasResource.isLoading;
  protected readonly isLoadingHistoriales = this.historialesResource.isLoading;
  protected readonly isSavingHistorial = this.historialMutationResource.isLoading;
  protected readonly isLoadingRecetas = this.recetasResource.isLoading;
  protected readonly isSavingReceta = this.recetaMutationResource.isLoading;
  protected readonly isDeletingReceta = this.recetaDeleteResource.isLoading;
  protected readonly isLoadingMedicamentos = this.medicamentosResource.isLoading;

  protected readonly citas = computed(() => this.citasResource.value() ?? []);
  protected readonly historiales = computed(() => this.sortHistoriales(this.historialesResource.value() ?? []));
  protected readonly recetas = computed(() => this.recetasResource.value() ?? []);
  protected readonly medicamentos = computed(() => this.medicamentosResource.value() ?? []);
  protected readonly selectedCita = computed(() => this.findSelectedCita());
  protected readonly selectedHistorial = computed(() => this.findSelectedHistorial());
  protected readonly canAssignReceta = computed(() => this.selectedHistorialId() !== null);
  protected readonly canEditRecetaFields = computed(
    () => this.canAssignReceta() && this.selectedMedicamentoId() !== null
  );
  protected readonly medicamentoCatalog = computed(() => this.buildMedicamentoCatalog(this.medicamentos()));
  protected readonly selectedMedicamento = computed(() => this.findSelectedMedicamento());
  protected readonly filteredDosisOptions = computed(() => this.getFilteredDosisOptions());

  private readonly recetaFieldsEffect = effect(() => {
    const canEdit = this.canEditRecetaFields();
    const { dosis, frecuencia, duracion, indicaciones } = this.recetaForm.controls;

    if (canEdit) {
      dosis.enable({ emitEvent: false });
      frecuencia.enable({ emitEvent: false });
      duracion.enable({ emitEvent: false });
      indicaciones.enable({ emitEvent: false });
      return;
    }

    dosis.disable({ emitEvent: false });
    frecuencia.disable({ emitEvent: false });
    duracion.disable({ emitEvent: false });
    indicaciones.disable({ emitEvent: false });
  });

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

  protected readonly historialErrorMessage = computed(() => {
    const error = this.historialesResource.error() ?? this.historialMutationResource.error();
    return error ? this.getErrorMessage(error) : null;
  });
  protected readonly recetaErrorMessage = computed(() => {
    const error =
      this.recetasResource.error() ?? this.recetaMutationResource.error() ?? this.recetaDeleteResource.error();
    return error ? this.getErrorMessage(error) : null;
  });

  private readonly initEffect = effect(() => {
    const medicoId = this.medicoId();
    if (medicoId) {
      this.citasRequest.set({ medicoId, nonce: Date.now() });
      this.medicamentosRequest.set(true);
    }
  });

  private readonly selectedCitaEffect = effect(() => {
    const items = this.filteredCitas();
    const currentId = this.selectedCitaId();

    if (!items.length) {
      this.selectedCitaId.set(null);
      this.resetSelectionState();
      return;
    }

    const isValid = currentId !== null && items.some((item) => this.resolveCitaId(item) === currentId);
    if (!isValid) {
      const nextId = this.resolveCitaId(items[0]);
      if (nextId) {
        this.selectedCitaId.set(nextId);
        this.resetSelectionState();
      }
    }
  });

  private readonly historialesInitEffect = effect(() => {
    const cita = this.selectedCita();
    const medicoId = this.medicoId();
    const pacienteId = cita ? this.resolveCitaPacienteId(cita) : null;

    if (pacienteId && medicoId) {
      this.historialesRequest.set({ pacienteId, medicoId, nonce: Date.now() });
      return;
    }

    this.historialesRequest.set(null);
    this.recetasRequest.set(null);
  });

  private readonly selectedHistorialEffect = effect(() => {
    const items = this.historiales();
    const currentId = this.selectedHistorialId();

    if (!items.length) {
      this.selectedHistorialId.set(null);
      return;
    }

    if (currentId === null) {
      return;
    }

    const isValid = items.some((item) => this.resolveHistorialId(item) === currentId);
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
      return;
    }

    this.recetasRequest.set(null);
  });

  private readonly historialMutationEffect = effect(() => {
    const status = this.historialMutationResource.status();
    if (status === 'error') {
      this.historialLocalError.set(this.getErrorMessage(this.historialMutationResource.error()));
      return;
    }

    if (status === 'resolved' && this.historialMutationResource.hasValue()) {
      if (this.historialMutationRequest() === null) {
        return;
      }

      const isEditing = Boolean(this.editingHistorial());
      const shouldAssignReceta = this.assignReceta();
      this.historialSuccessMessage.set(isEditing ? 'Historial actualizado.' : 'Historial creado.');
      this.historialLocalError.set(null);
      this.editingHistorial.set(null);
      this.resetHistorialForm();
      this.refreshHistoriales();

      const response = this.historialMutationResource.value();
      const responseId = response ? this.resolveHistorialId(response) : null;
      if (!isEditing) {
        if (responseId && shouldAssignReceta) {
          this.selectedHistorialId.set(responseId);
        } else {
          this.selectedHistorialId.set(null);
        }
      }

      this.assignReceta.set(false);
      this.pendingHistorialCreate.set(null);
      this.historialMutationRequest.set(null);
    }
  });

  private readonly recetaMutationEffect = effect(() => {
    const status = this.recetaMutationResource.status();
    if (status === 'error') {
      this.recetaLocalError.set(this.getErrorMessage(this.recetaMutationResource.error()));
      return;
    }

    if (status === 'resolved' && this.recetaMutationResource.hasValue()) {
      if (this.recetaMutationRequest() === null) {
        return;
      }

      this.recetaSuccessMessage.set('Medicamento asignado.');
      this.recetaLocalError.set(null);
      this.resetRecetaForm();
      this.refreshRecetas();
      this.recetaMutationRequest.set(null);
    }
  });

  private readonly recetaDeleteEffect = effect(() => {
    const status = this.recetaDeleteResource.status();
    if (status === 'error') {
      this.recetaLocalError.set(this.getErrorMessage(this.recetaDeleteResource.error()));
      return;
    }

    if (status === 'resolved' && this.recetaDeleteResource.hasValue()) {
      if (this.recetaDeleteRequest() === null) {
        return;
      }

      this.recetaSuccessMessage.set('Receta eliminada.');
      this.recetaLocalError.set(null);
      this.refreshRecetas();
      this.recetaDeleteRequest.set(null);
    }
  });

  protected onFilterDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterDate.set(value);
    this.currentPage.set(1);
  }

  protected selectCita(cita: Cita): void {
    const citaId = this.resolveCitaId(cita);
    if (!citaId) {
      return;
    }

    this.selectedCitaId.set(citaId);
    this.resetSelectionState();
  }

  protected submitHistorial(): void {
    const cita = this.selectedCita();
    const medicoId = this.medicoId();
    const pacienteId = cita ? this.resolveCitaPacienteId(cita) : null;

    if (!cita || !pacienteId || !medicoId) {
      this.historialLocalError.set('Selecciona una cita valida para continuar.');
      return;
    }

    this.historialLocalError.set(null);
    this.historialSuccessMessage.set(null);
    this.historialForm.markAllAsTouched();
    if (this.historialForm.invalid) {
      this.historialLocalError.set('Completa sintomas, observaciones y tratamiento.');
      return;
    }

    const formValue = this.historialForm.getRawValue();
    const sintomas = (formValue.sintomas ?? '').trim();
    const observaciones = (formValue.observaciones ?? '').trim();
    const tratamiento = (formValue.tratamiento ?? '').trim();
    if (!sintomas || !observaciones || !tratamiento) {
      this.historialLocalError.set('Completa sintomas, observaciones y tratamiento.');
      return;
    }

    const payload = {
      fecha: this.toOptionalValue(formValue.fecha),
      motivo: this.toOptionalValue(formValue.motivo),
      sintomas,
      diagnostico: this.toOptionalValue(formValue.diagnostico),
      observaciones,
      tratamiento,
      notas: this.toOptionalValue(formValue.notas)
    };

    const editing = this.editingHistorial();
    if (editing) {
      const historialId = this.resolveHistorialId(editing);
      if (!historialId) {
        this.historialLocalError.set('No pudimos identificar el historial.');
        return;
      }

      this.historialMutationRequest.set({ mode: 'update', id: historialId, payload });
      return;
    }

    const createPayload: HistorialClinicoCreatePayload = {
      id_paciente: pacienteId,
      id_medico: medicoId,
      ...payload
    };

    if (!this.assignReceta()) {
      this.pendingHistorialCreate.set(createPayload);
      this.showNoRecetaModal.set(true);
      return;
    }

    this.historialMutationRequest.set({ mode: 'create', payload: createPayload });
  }

  protected toggleAssignReceta(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.assignReceta.set(checked);
  }

  protected confirmHistorialWithoutReceta(): void {
    const pending = this.pendingHistorialCreate();
    this.showNoRecetaModal.set(false);

    if (!pending) {
      return;
    }

    this.historialMutationRequest.set({ mode: 'create', payload: pending });
    this.pendingHistorialCreate.set(null);
  }

  protected cancelHistorialWithoutReceta(): void {
    this.showNoRecetaModal.set(false);
    this.pendingHistorialCreate.set(null);
  }

  protected editHistorial(historial: HistorialClinico): void {
    this.editingHistorial.set(historial);
    this.historialLocalError.set(null);
    this.historialSuccessMessage.set(null);
    this.selectedHistorialId.set(this.resolveHistorialId(historial));

    this.historialForm.patchValue({
      fecha: this.resolveHistorialRawFecha(historial) ?? '',
      motivo: historial.motivo ?? '',
      sintomas: historial.sintomas ?? '',
      diagnostico: historial.diagnostico ?? '',
      observaciones: historial.observaciones ?? '',
      tratamiento: historial.tratamiento ?? '',
      notas: historial.notas ?? ''
    });
  }

  protected cancelHistorialEdit(): void {
    this.editingHistorial.set(null);
    this.resetHistorialForm();
  }

  protected selectHistorial(historial: HistorialClinico): void {
    const historialId = this.resolveHistorialId(historial);
    if (!historialId) {
      return;
    }

    this.selectedHistorialId.set(historialId);
    this.recetaSuccessMessage.set(null);
    this.recetaLocalError.set(null);
  }

  protected submitReceta(): void {
    this.recetaForm.markAllAsTouched();
    if (this.recetaForm.invalid) {
      return;
    }

    const historialId = this.selectedHistorialId();
    if (!historialId) {
      this.recetaLocalError.set('Selecciona un historial para asignar medicamentos.');
      return;
    }

    this.recetaLocalError.set(null);
    this.recetaSuccessMessage.set(null);

    const formValue = this.recetaForm.getRawValue();
    const medicamentoId = Number(formValue.medicamento_id);
    if (!medicamentoId) {
      this.recetaLocalError.set('Selecciona un medicamento valido.');
      return;
    }

    const payload: RecetaMedicaCreatePayload = {
      id_historial: historialId,
      id_medicamento: medicamentoId,
      dosis: this.toOptionalValue(formValue.dosis),
      frecuencia: this.toOptionalValue(formValue.frecuencia),
      duracion: this.toOptionalValue(formValue.duracion),
      indicaciones: this.toOptionalValue(formValue.indicaciones)
    };

    this.recetaMutationRequest.set({ mode: 'create', payload });
  }

  protected onMedicamentoChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.selectedMedicamentoId.set(Number.isFinite(value) && value ? value : null);
    this.recetaForm.patchValue(
      { dosis: '', frecuencia: '', duracion: '', indicaciones: '' },
      { emitEvent: false }
    );
  }

  protected deleteReceta(receta: RecetaMedica): void {
    const recetaId = this.resolveRecetaId(receta);
    if (!recetaId) {
      return;
    }

    const confirmed = confirm('Seguro que deseas eliminar esta receta?');
    if (!confirmed) {
      return;
    }

    this.recetaDeleteRequest.set(recetaId);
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

  protected trackHistorial(_: number, historial: HistorialClinico): number {
    return this.resolveHistorialId(historial) ?? 0;
  }

  protected trackReceta(_: number, receta: RecetaMedica): number {
    return this.resolveRecetaId(receta) ?? 0;
  }

  protected getHistorialTitle(historial: HistorialClinico): string {
    const motivo = historial.motivo?.trim();
    if (motivo) {
      return motivo;
    }

    return 'Consulta clinica';
  }

  protected getHistorialFecha(historial: HistorialClinico): string {
    return this.resolveHistorialFecha(historial);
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

  private resetSelectionState(): void {
    this.selectedHistorialId.set(null);
    this.editingHistorial.set(null);
    this.historialSuccessMessage.set(null);
    this.recetaSuccessMessage.set(null);
    this.historialLocalError.set(null);
    this.recetaLocalError.set(null);
    this.resetHistorialForm();
    this.resetRecetaForm();
  }

  private refreshCitas(): void {
    const current = this.citasRequest();
    if (current) {
      this.citasRequest.set({ medicoId: current.medicoId, nonce: Date.now() });
    }
  }

  private refreshHistoriales(): void {
    const current = this.historialesRequest();
    if (current) {
      this.historialesRequest.set({ ...current, nonce: Date.now() });
    }
  }

  private refreshRecetas(): void {
    const current = this.recetasRequest();
    if (current) {
      this.recetasRequest.set({ ...current, nonce: Date.now() });
    }
  }

  private resetHistorialForm(): void {
    this.historialForm.reset({
      fecha: '',
      motivo: '',
      sintomas: '',
      diagnostico: '',
      observaciones: '',
      tratamiento: '',
      notas: ''
    });
  }

  private resetRecetaForm(): void {
    this.recetaForm.reset({
      medicamento_id: null,
      dosis: { value: '', disabled: true },
      frecuencia: { value: '', disabled: true },
      duracion: { value: '', disabled: true },
      indicaciones: { value: '', disabled: true }
    });
    this.selectedMedicamentoId.set(null);
  }

  private findSelectedCita(): Cita | null {
    const id = this.selectedCitaId();
    if (!id) {
      return null;
    }

    return this.citas().find((cita) => this.resolveCitaId(cita) === id) ?? null;
  }

  private findSelectedHistorial(): HistorialClinico | null {
    const id = this.selectedHistorialId();
    if (!id) {
      return null;
    }

    return this.historiales().find((item) => this.resolveHistorialId(item) === id) ?? null;
  }

  private findSelectedMedicamento(): Medicamento | null {
    const id = this.selectedMedicamentoId();
    if (!id) {
      return null;
    }

    return this.medicamentos().find((item) => this.resolveMedicamentoId(item) === id) ?? null;
  }

  private getFilteredDosisOptions(): { value: string; label: string }[] {
    const medicamento = this.selectedMedicamento();
    const tipo = medicamento?.tipo_medicamento?.trim();
    if (!tipo) {
      return this.dosisOptions;
    }

    return this.dosisByTipo.get(tipo) ?? this.dosisOptions;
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

  private toOptionalValue(value: string | null | undefined): string | undefined {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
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

  private resolveCitaPacienteId(cita: Cita): number | null {
    return cita.paciente_id ?? cita.id_paciente ?? cita.paciente?.id ?? cita.paciente?.id_usuario ?? null;
  }

  private resolveHistorialId(historial: HistorialClinico): number | null {
    return historial.id ?? historial.id_historial ?? null;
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
      ultima_actualizacion?: string;
      created_at?: string;
      updated_at?: string;
    }).ultima_actualizacion;

    return (
      raw ??
      (historial as { fecha?: string }).fecha ??
      (historial as { fecha_consulta?: string }).fecha_consulta ??
      (historial as { created_at?: string }).created_at ??
      (historial as { updated_at?: string }).updated_at ??
      null
    );
  }

  private formatDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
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
