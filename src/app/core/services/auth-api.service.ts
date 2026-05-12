import { Injectable, inject } from '@angular/core';

import type {
  IdentificacionPayload,
  LoginPayload,
  LoginResponse,
  MessageResponse,
  OtpVerifyResponse,
  OtpPayload,
  SendOtpPayload,
  SendOtpResponse,
  SetPasswordPayload,
  ValidarIdentificacionResponse
} from '../interfaces/auth';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly api = inject(ApiClientService);

  login(payload: LoginPayload): Promise<LoginResponse> {
    return this.api.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: payload,
      requiresAuth: false
    });
  }

  validarIdentificacion(payload: IdentificacionPayload): Promise<ValidarIdentificacionResponse> {
    return this.api.request<ValidarIdentificacionResponse>('/auth/registro/validar', {
      method: 'POST',
      body: payload,
      requiresAuth: false
    });
  }

  solicitarOtp(payload: SendOtpPayload): Promise<SendOtpResponse> {
    return this.api.request<SendOtpResponse>('/auth/registro/consulta', {
      method: 'POST',
      body: payload,
      requiresAuth: false
    });
  }

  verificarOtp(payload: OtpPayload): Promise<OtpVerifyResponse> {
    return this.api.request<OtpVerifyResponse>('/auth/otp/verificar', {
      method: 'POST',
      body: payload,
      requiresAuth: false
    });
  }

  setPassword(payload: SetPasswordPayload): Promise<MessageResponse> {
    return this.api.request<MessageResponse>('/auth/otp/set-password', {
      method: 'POST',
      body: payload
    });
  }
}
