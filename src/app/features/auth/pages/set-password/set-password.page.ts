import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { defer, from, of } from 'rxjs';

import { ApiError } from '../../../../core/services/api-client.service';
import { AuthApiService } from '../../../../core/services/auth-api.service';
import type { MessageResponse } from '../../../../core/interfaces/auth';

type OtpFlow = 'signup' | 'reset-password';

type OtpContext = {
  identificacion: string;
  codigo: string;
};

@Component({
  selector: 'cf-set-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './set-password.page.html',
  styleUrl: './set-password.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SetPasswordPageComponent {
  private fb = inject(FormBuilder);
  private authApi = inject(AuthApiService);
  private router = inject(Router);

  protected readonly passwordForm = this.fb.group({
    contrasena: [
      '',
      [
        Validators.required,
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/)
      ]
    ]
  });

  protected readonly password = signal('');
  protected readonly hasMinLength = computed(() => this.password().length >= 8);
  protected readonly hasLowercase = computed(() => /[a-z]/.test(this.password()));
  protected readonly hasUppercase = computed(() => /[A-Z]/.test(this.password()));
  protected readonly hasSpecial = computed(() => /[^A-Za-z0-9]/.test(this.password()));

  private readonly otpContext = signal<OtpContext | null>(null);
  private readonly flow = signal<OtpFlow | null>(null);

  protected readonly hasContext = computed(() => !!this.otpContext());
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly title = computed(() =>
    this.flow() === 'signup' ? 'Crear contrasena' : 'Nueva contrasena'
  );
  protected readonly eyebrow = computed(() =>
    this.flow() === 'signup' ? 'Registro' : 'Recuperacion'
  );
  protected readonly description = computed(() =>
    this.flow() === 'signup'
      ? 'Configura tu contrasena para finalizar el registro.'
      : 'Configura tu nueva contrasena para recuperar el acceso.'
  );
  protected readonly returnPath = computed(() => {
    const flow = this.flow();
    if (flow === 'signup') {
      return '/auth/signup';
    }
    if (flow === 'reset-password') {
      return '/auth/reset-password';
    }
    return '/auth/login';
  });

  private readonly confirmRequest = signal<
    { identificacion: string; codigo: string; contrasena: string } | undefined
  >(undefined);

  protected readonly setPasswordResource = rxResource<
    MessageResponse | null,
    { identificacion: string; codigo: string; contrasena: string } | undefined
  >({
    params: () => this.confirmRequest(),
    defaultValue: null,
    stream: ({ params }) =>
      params ? defer(() => from(this.authApi.setPassword(params))) : of(null)
  });

  protected readonly isSaving = this.setPasswordResource.isLoading;

  constructor() {
    const state = (this.router.getCurrentNavigation()?.extras.state ?? history.state) as
      | { identificacion?: string; codigo?: string; flow?: OtpFlow }
      | undefined;

    const identificacion = state?.identificacion?.trim() ?? '';
    const codigo = state?.codigo?.trim() ?? '';
    const flow = state?.flow ?? null;

    if (identificacion && codigo) {
      this.otpContext.set({ identificacion, codigo });
    }

    if (flow === 'signup' || flow === 'reset-password') {
      this.flow.set(flow);
    }
  }

  private readonly setPasswordEffect = effect(() => {
    const status = this.setPasswordResource.status();
    if (status === 'error') {
      this.errorMessage.set(
        this.getFriendlyError(this.setPasswordResource.error(), {
          400: 'No pudimos actualizar tu contrasena. Verifica los datos.'
        })
      );
      return;
    }

    if (status === 'resolved' && this.setPasswordResource.hasValue()) {
      const response = this.setPasswordResource.value();
      if (response) {
        this.successMessage.set(response.message ?? 'Contrasena actualizada.');
        this.passwordForm.reset();
        this.password.set('');
        void this.router.navigate(['/auth/login']);
      }
    }
  });

  protected onPasswordInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.password.set(target.value);
  }

  protected submitPassword(): void {
    if (!this.hasContext()) {
      this.errorMessage.set('No encontramos el codigo OTP. Solicitalo nuevamente.');
      return;
    }

    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const context = this.otpContext();
    if (!context) {
      this.errorMessage.set('No encontramos el codigo OTP. Solicitalo nuevamente.');
      return;
    }

    const contrasena = this.passwordForm.getRawValue().contrasena ?? '';

    this.confirmRequest.set({
      identificacion: context.identificacion,
      codigo: context.codigo,
      contrasena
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
