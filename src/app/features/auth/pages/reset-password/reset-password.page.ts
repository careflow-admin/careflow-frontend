import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { defer, from, of, tap } from 'rxjs';

import { ApiError } from '../../../../core/services/api-client.service';
import { AuthApiService } from '../../../../core/services/auth-api.service';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { OtpVerifyResponse } from '../../../../core/interfaces/auth';

@Component({
  selector: 'cf-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.page.html',
  styleUrl: './reset-password.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPasswordPageComponent {
  private fb = inject(FormBuilder);
  private authApi = inject(AuthApiService);
  private session = inject(AuthSessionService);
  private router = inject(Router);

  protected readonly step = signal(1);
  protected readonly identificacion = signal('');
  protected readonly correo = signal<string | null>(null);

  protected readonly identificationForm = this.fb.group({
    identificacion: ['', [Validators.required, Validators.minLength(6)]]
  });

  protected readonly otpForm = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
  });

  private readonly validateRequest = signal<{ identificacion: string } | undefined>(undefined);
  private readonly sendOtpRequest = signal<{ identificacion: string } | undefined>(undefined);
  private readonly confirmRequest = signal<{
    identificacion: string;
    codigo: string;
  } | undefined>(undefined);

  protected readonly validateResource = rxResource<
    { message: string; correo: string } | null,
    { identificacion: string } | undefined
  >({
    params: () => this.validateRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? defer(() => from(this.authApi.validarIdentificacion(params))) : of(null)
  });

  protected readonly sendOtpResource = rxResource<
    { message: string; correo: string; expira_en: string } | null,
    { identificacion: string } | undefined
  >({
    params: () => this.sendOtpRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? defer(() => from(this.authApi.solicitarOtp(params))) : of(null)
  });

  protected readonly confirmResource = rxResource<
    OtpVerifyResponse | null,
    { identificacion: string; codigo: string } | undefined
  >({
    params: () => this.confirmRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params
        ? defer(() =>
            from(this.authApi.verificarOtp({
              identificacion: params.identificacion,
              codigo: params.codigo
            })).pipe(
              tap((response) => this.session.setToken(response.access_token, response.token_type))
            )
          )
        : of(null)
  });

  protected readonly isValidating = this.validateResource.isLoading;
  protected readonly isSending = this.sendOtpResource.isLoading;
  protected readonly isConfirming = this.confirmResource.isLoading;
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly expiresAt = signal<string | null>(null);

  private readonly validateEffect = effect(() => {
    const status = this.validateResource.status();
    if (status === 'error') {
      this.errorMessage.set(
        this.getFriendlyError(this.validateResource.error(), {
          404: 'Usuario no encontrado. Verifica la identificacion.',
          400: 'El usuario ya tiene contrasena. Inicia sesion.'
        })
      );
      return;
    }

    if (status === 'resolved' && this.validateResource.hasValue()) {
      const response = this.validateResource.value();
      if (response) {
        this.correo.set(response.correo);
        this.successMessage.set(response.message);
        this.step.set(2);
      }
    }
  });

  private readonly sendOtpEffect = effect(() => {
    const status = this.sendOtpResource.status();
    if (status === 'error') {
      this.errorMessage.set(
        this.getFriendlyError(this.sendOtpResource.error(), {
          404: 'Usuario no encontrado. Verifica la identificacion.',
          400: 'El usuario ya tiene contrasena. Inicia sesion.'
        })
      );
      return;
    }

    if (status === 'resolved' && this.sendOtpResource.hasValue()) {
      const response = this.sendOtpResource.value();
      if (response) {
        this.expiresAt.set(response.expira_en);
        this.correo.set(response.correo);
        this.successMessage.set(response.message);
        this.step.set(3);
      }
    }
  });

  private readonly confirmEffect = effect(() => {
    const status = this.confirmResource.status();
    if (status === 'error') {
      this.errorMessage.set(
        this.getFriendlyError(this.confirmResource.error(), {
          400: 'Codigo OTP invalido. Intenta de nuevo.',
          404: 'Usuario no encontrado. Verifica la identificacion.'
        })
      );
      return;
    }

    if (status === 'resolved' && this.confirmResource.hasValue()) {
      const payload = this.confirmRequest();
      if (payload) {
        void this.router.navigate(['/auth/set-password'], {
          state: {
            identificacion: payload.identificacion,
            codigo: payload.codigo,
            flow: 'reset-password'
          }
        });
      }
    }
  });

  protected validateIdentificacion(): void {
    this.identificationForm.markAllAsTouched();
    if (this.identificationForm.invalid) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const identificacion = this.identificationForm.getRawValue().identificacion?.trim() ?? '';
    this.identificacion.set(identificacion);
    this.validateRequest.set({ identificacion });
  }

  protected sendOtp(): void {
    const identificacion = this.identificacion();
    if (!identificacion) {
      this.errorMessage.set('Debes validar tu identificacion primero.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.expiresAt.set(null);
    this.sendOtpRequest.set({ identificacion });
  }

  protected confirmOtp(): void {
    this.otpForm.markAllAsTouched();
    if (this.otpForm.invalid) {
      return;
    }

    const identificacion = this.identificacion();
    if (!identificacion) {
      this.errorMessage.set('Debes validar tu identificacion primero.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const { codigo } = this.otpForm.getRawValue();

    this.confirmRequest.set({
      identificacion,
      codigo: codigo?.trim() ?? ''
    });
  }

  private getFriendlyError(error: Error | undefined, overrides: Record<number, string>): string {
    if (error instanceof ApiError) {
      const override = overrides[error.status];
      if (override) {
        return override;
      }

      return error.message;
    }

    if (error?.message) {
      return error.message;
    }

    return 'No pudimos completar la solicitud. Intenta mas tarde.';
  }
}
