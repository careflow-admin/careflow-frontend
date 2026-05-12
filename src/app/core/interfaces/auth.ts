import type { UserRole } from './usuario';

export interface AuthUser {
  id_usuario: number;
  nombre: string;
  correo: string;
  rol: UserRole;
}

export interface LoginPayload {
  identificacion: string;
  contrasena: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  usuario: AuthUser;
}

export interface IdentificacionPayload {
  identificacion: string;
}

export interface ValidarIdentificacionResponse {
  message: string;
  correo: string;
}

export interface OtpPayload extends IdentificacionPayload {
  codigo: string;
}

export interface SendOtpPayload extends IdentificacionPayload {}

export interface SetPasswordPayload extends OtpPayload {
  contrasena: string;
}

export interface SendOtpResponse {
  message: string;
  correo: string;
  expira_en: string;
}

export interface OtpVerifyResponse {
  message: string;
  expira_en: string;
  access_token: string;
  token_type: string;
}

export interface MessageResponse {
  message: string;
}
