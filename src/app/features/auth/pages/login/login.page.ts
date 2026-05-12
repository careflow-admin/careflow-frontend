import { Component, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { defer, from, of } from 'rxjs';

import { ApiError } from '../../../../core/services/api-client.service';
import { AuthApiService } from '../../../../core/services/auth-api.service';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { LoginPayload, LoginResponse } from '../../../../core/interfaces/auth';

@Component({
  selector: 'cf-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.page.html',
  styleUrl: './login.page.css'
})
export class LoginPageComponent {
  private fb = inject(FormBuilder);
  private authApi = inject(AuthApiService);
  private router = inject(Router);
  private session = inject(AuthSessionService);

  private readonly loginRequest = signal<LoginPayload | undefined>(undefined);

  protected readonly loginResource = rxResource<LoginResponse | null, LoginPayload | undefined>({
    params: () => this.loginRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? defer(() => from(this.authApi.login(params))) : of(null)
  });

  protected readonly form = this.fb.group({
    identifier: ['', [Validators.required]],
    password: ['', [Validators.required]],
    remember: [false]
  });

  protected readonly isLoading = this.loginResource.isLoading;
  protected readonly errorMessage = signal<string | null>(null);

  private readonly loginEffect = effect(() => {
    const status = this.loginResource.status();

    if (status === 'error') {
      this.errorMessage.set(this.getFriendlyError(this.loginResource.error()));
      return;
    }

    if (status === 'resolved' && this.loginResource.hasValue()) {
      const response = this.loginResource.value();
      if (response) {
        this.session.setSession(response);
        void this.router.navigate(['/dashboard']);
      }
    }
  });

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    this.errorMessage.set(null);

    const { identifier, password } = this.form.getRawValue();
    this.loginRequest.set({
      identificacion: identifier?.trim() ?? '',
      contrasena: password ?? ''
    });
  }

  private getFriendlyError(error: Error | undefined): string {
    if (error instanceof ApiError) {
      const knownMessages: Record<number, string> = {
        400: 'Usuario sin contrasena. Completa el registro para continuar.',
        401: 'Contrasena incorrecta. Intenta de nuevo.',
        404: 'Usuario no encontrado. Verifica tu identificacion.'
      };

      return knownMessages[error.status] ?? error.message;
    }

    if (error?.message) {
      return error.message;
    }

    return 'No pudimos iniciar sesion. Intenta mas tarde.';
  }
}
