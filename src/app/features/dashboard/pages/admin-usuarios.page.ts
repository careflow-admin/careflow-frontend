import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { of } from 'rxjs';

import { UsuarioService } from '../../../core/services/usuario.service';
import type { Usuario, UserRole } from '../../../core/interfaces/usuario';

type UserMutation =
  | { mode: 'create'; payload: Partial<Usuario> }
  | { mode: 'update'; id: number; payload: Partial<Usuario> };

@Component({
  selector: 'cf-admin-usuarios',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-usuarios.page.html',
  styleUrl: './admin-usuarios.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminUsuariosPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly editingUser = signal<Usuario | null>(null);

  protected readonly userForm = this.fb.group({
    nombre: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    rol: ['paciente', Validators.required]
  });

  private readonly usuariosRequest = signal<number>(0);
  private readonly userMutationRequest = signal<UserMutation | null>(null);
  private readonly deleteRequest = signal<number | null>(null);

  protected readonly usuariosResource = rxResource<Usuario[] | null, number>({
    params: () => this.usuariosRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.usuarioService.getAll() : of(null))
  });

  protected readonly userMutationResource = rxResource<Usuario | null, UserMutation | null>({
    params: () => this.userMutationRequest(),
    defaultValue: null,
    stream: ({ params }) => {
      if (!params) {
        return of(null);
      }

      if (params.mode === 'create') {
        return this.usuarioService.create(params.payload);
      }

      return this.usuarioService.update(params.id, params.payload);
    }
  });

  protected readonly deleteResource = rxResource<void | null, number | null>({
    params: () => this.deleteRequest(),
    defaultValue: null,
    stream: ({ params }) => (params ? this.usuarioService.remove(params) : of(null))
  });

  protected readonly isLoadingUsers = this.usuariosResource.isLoading;
  protected readonly isSavingUser = this.userMutationResource.isLoading;

  protected readonly usuarios = computed(() => this.usuariosResource.value() ?? []);

  private readonly userPageSize = 6;
  protected readonly userPage = signal(1);

  protected readonly userTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.usuarios().length / this.userPageSize))
  );

  protected readonly pagedUsers = computed(() => {
    const start = (this.userPage() - 1) * this.userPageSize;
    return this.usuarios().slice(start, start + this.userPageSize);
  });

  private readonly initEffect = effect(() => {
    this.usuariosRequest.set(Date.now());
  });

  private readonly userMutationEffect = effect(() => {
    const status = this.userMutationResource.status();
    if (status === 'error') {
      this.errorMessage.set(this.getErrorMessage(this.userMutationResource.error()));
      return;
    }

    if (status === 'resolved' && this.userMutationResource.hasValue()) {
      if (this.userMutationRequest() === null) {
        return;
      }

      this.successMessage.set('Usuario guardado.');
      this.resetUserForm();
      this.refreshUsuarios();
    }
  });

  private readonly deleteEffect = effect(() => {
    const status = this.deleteResource.status();
    if (status === 'error') {
      this.errorMessage.set(this.getErrorMessage(this.deleteResource.error()));
      return;
    }

    if (status === 'resolved' && this.deleteResource.hasValue()) {
      if (this.deleteRequest() === null) {
        return;
      }

      this.successMessage.set('Usuario eliminado.');
      this.refreshUsuarios();
    }
  });

  protected submitUser(): void {
    this.userForm.markAllAsTouched();
    if (this.userForm.invalid) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const payload = this.userForm.getRawValue();
    const data = {
      nombre: payload.nombre ?? '',
      correo: payload.correo ?? '',
      rol: payload.rol as UserRole
    };

    const editing = this.editingUser();
    if (editing) {
      const id = this.resolveUserId(editing);
      if (id) {
        this.userMutationRequest.set({ mode: 'update', id, payload: data });
      }
      return;
    }

    this.userMutationRequest.set({ mode: 'create', payload: data });
  }

  protected editUser(user: Usuario): void {
    this.editingUser.set(user);
    this.userForm.patchValue({
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol
    });
  }

  protected cancelEdit(): void {
    this.resetUserForm();
  }

  protected deleteUser(user: Usuario): void {
    const id = this.resolveUserId(user);
    if (!id) {
      return;
    }

    const confirmed = confirm('Seguro que deseas eliminar este usuario?');
    if (!confirmed) {
      return;
    }

    this.deleteRequest.set(id);
  }

  protected previousUserPage(): void {
    this.userPage.update((page) => Math.max(1, page - 1));
  }

  protected nextUserPage(): void {
    this.userPage.update((page) => Math.min(this.userTotalPages(), page + 1));
  }

  protected trackUser(_: number, user: Usuario): number {
    return this.resolveUserId(user) ?? 0;
  }

  private refreshUsuarios(): void {
    this.usuariosRequest.set(Date.now());
  }

  private resetUserForm(): void {
    this.editingUser.set(null);
    this.userForm.reset({ rol: 'paciente' });
  }

  private resolveUserId(user: Usuario): number | null {
    return user.id ?? user.id_usuario ?? null;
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
