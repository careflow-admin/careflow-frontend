# CareFlow Frontend - Reporte detallado

## Resumen

- Aplicacion web SPA para gestion clinica con autenticacion, agenda de citas y paneles por rol.
- Angular 21 en modo standalone (sin NgModules), RxJS y Tailwind CSS 4.
- Navegacion por rutas con guards de autenticacion y rol.
- Sesion con tokens Bearer en localStorage y resolucion de usuario actual.

## Stack tecnico

- Angular: 21.2 (standalone, signals, rxResource)
- RxJS: 7.8
- Tailwind CSS: 4.2
- TypeScript: 5.9
- Tests: comando `ng test`

## Arquitectura y arranque

- `bootstrapApplication` arranca la app con `App` y `appConfig`.
- `appConfig` registra router, HttpClient con interceptor de auth y listeners globales de error.
- Componente raiz `App` solo provee el `RouterOutlet`.

## Ruteo y navegacion

- `/` redirige a `/dashboard`.
- `/auth` carga el feature de autenticacion y usa `AuthShellComponent`.
  - `/auth/login`
  - `/auth/signup`
  - `/auth/reset-password`
  - `/auth/set-password`
- `/dashboard` carga el feature principal y usa `DashboardShellComponent`.
  - `/dashboard` renderiza `DashboardHome` y redirige segun rol.
  - `/dashboard/paciente` (solo rol paciente)
  - `/dashboard/doctor` (solo rol medico)
  - `/dashboard/admin` (solo rol admin)
    - `/dashboard/admin/usuarios`
    - `/dashboard/admin/citas`
    - `/dashboard/admin/metricas`
- Ruta comodin `**` redirige a `/dashboard`.

### Guards

- `authGuard`:
  - Requiere token en storage.
  - Si no hay token, redirige a `/auth/login`.
  - Si hay token, carga usuario actual con `CurrentUserService`.
- `roleGuard`:
  - Valida roles permitidos definidos en la ruta.
  - Si el rol no coincide, redirige al dashboard del rol real.
  - Si falla la carga del usuario, redirige a `/auth/login`.

## Autenticacion y sesion

### Login

- Formulario con `identificacion` y `contrasena` (campo `remember` sin uso actual).
- Llama `AuthApiService.login`.
- En exito, `AuthSessionService.setSession` y navega a `/dashboard`.
- Mensajes de error amigables por codigo HTTP (400, 401, 404).

### Signup (registro)

- Flujo de 3 pasos:
  1. Validar identificacion.
  2. Solicitar OTP.
  3. Verificar OTP.
- OTP de 6 digitos con validacion por regex.
- Al verificar OTP, guarda token temporal y navega a `/auth/set-password` con `flow=signup`.

### Reset password

- Flujo identico al signup (validar identificacion, solicitar OTP, verificar OTP).
- Al verificar OTP, navega a `/auth/set-password` con `flow=reset-password`.

### Set password

- Requiere contexto OTP (identificacion + codigo) via `state`.
- Regla de complejidad: minimo 8, mayuscula, minuscula y caracter especial.
- Al guardar, muestra mensaje y redirige a `/auth/login`.

### Sesion y storage

- `AuthStorageService` persiste `access_token` y `token_type` en localStorage.
- `AuthSessionService` mantiene signals para token, tipo y usuario.
- `AuthInterceptor` agrega header `Authorization: Bearer <token>` a HttpClient.
- `ApiClientService` (fetch) agrega auth por header si aplica y maneja 401:
  - limpia sesion y redirige a `/auth/login`.

## Servicios y endpoints

### Auth

- `POST /auth/login`
- `POST /auth/registro/validar`
- `POST /auth/registro/consulta`
- `POST /auth/otp/verificar`
- `POST /auth/otp/set-password`
- `GET /auth/me` (via `CurrentUserService`)

### Usuarios

- `GET /usuarios/`
- `GET /usuarios/{id}/`
- `POST /usuarios/`
- `PATCH /usuarios/{id}/`
- `DELETE /usuarios/{id}/`
- `GET /auth/me/` (via `UsuarioService`)

### Citas

- `GET /citas/`
- `GET /citas/{id}/`
- `GET /citas/?paciente_id={id}`
- `GET /citas/?medico_id={id}`
- `POST /citas/`
- `PATCH /citas/{id}/`
- `DELETE /citas/{id}/`

### Catalogos y disponibilidad

- `GET /especialidades/`
- `GET /medicos/`
- `GET /horarios/medico/{id}/disponibilidad/`

## Modelos de datos

- `UserRole`: `admin | medico | paciente`
- `Usuario`: `id`, `id_usuario?`, `id_medico?`, `nombre`, `correo`, `rol`, `activo?`
- `AuthUser`: `id_usuario`, `nombre`, `correo`, `rol`
- `LoginPayload`: `identificacion`, `contrasena`
- `LoginResponse`: `access_token`, `token_type`, `usuario`
- `Medico`: `id_usuario?`, `id_medico?`, `especialidad_id?`, `especialidad?`, `data`
- `Especialidad`: `id?`, `id_especialidad?`, `nombre`
- `HorarioDisponibilidad`: `dia`, `hora_inicio`, `hora_fin`, `id_medico?`, `id_horario?`
- `Cita`:
  - ids: `id?`, `id_cita?`, `paciente_id`, `medico_id`
  - datos: `fecha`, `hora`, `estado`, `motivo?`
  - relaciones: `medico?`, `paciente?`
- `CitaCreatePayload`: `id_paciente`, `id_medico`, `fecha`, `hora`, `estado?`
- `CitaUpdatePayload`: `estado?`, `fecha?`, `hora?`, `medico_id?`, `motivo?`

## Funcionalidad por area y rol

### DashboardShell (layout)

- Navegacion dinamica segun rol con labels y descripciones.
- Menu lateral y menu de perfil con toggle.
- Logout limpia sesion y usuario actual.

### Admin

- **AdminDashboard**: contenedor con `RouterOutlet` para subrutas.
- **Usuarios**:
  - Listado de usuarios con paginacion (6 por pagina).
  - Crear y editar usuario con formulario reactivo.
  - Eliminar usuario con confirmacion.
  - Roles: `admin`, `medico`, `paciente`.
- **Citas**:
  - Listado global con filtro por fecha.
  - Paginacion (6 por pagina).
- **Metricas**:
  - KPIs: total de citas, pendientes, no completadas, usuarios registrados.
  - Desglose por estado y roles.
  - Insights basados en volumen, cancelaciones y pendientes.
  - Mensajes de error controlados.

### Medico

- **DoctorDashboard**:
  - Lista de citas asignadas al medico (por `medico_id`).
  - Filtro por fecha y paginacion.
  - Acciones: confirmar o rechazar citas pendientes.
  - Contadores de pendientes, confirmadas y rechazadas.

### Paciente

- **PacienteDashboard**:
  - Lista de citas propias con filtro por fecha y paginacion.
  - Cancelacion de citas en estado `pendiente`.
  - Creacion de cita con formulario y flujo guiado:
    - Seleccion de especialidad.
    - Seleccion de medico filtrado por especialidad.
    - Carga de disponibilidad por medico.
    - Calendario de 30 dias con fechas habilitadas.
    - Slots de 30 minutos generados desde `hora_inicio` y `hora_fin`.

## Estado y patrones UI

- `signal` y `computed` para estado local.
- `rxResource` para data fetching y manejo de loading/error.
- `effect` para side effects y refrescos.
- Formularios reactivos con validaciones (min length, regex, email).

## Estilos y branding

- Tailwind CSS 4 via `@import 'tailwindcss'`.
- Fuentes Google: Instrument Sans y Space Grotesk.
- Tokens CSS en `:root` para color y superficies.
- Componentes base: `.cf-input`, `.cf-btn-primary`, `.cf-btn-ghost`, `.cf-link`.

## Configuracion y scripts

- `environment.ts` (prod): `BASE_URL` apunta al backend en Render.
- `environment.development.ts` (dev): `BASE_URL` = `http://localhost:8000`.
- Scripts:
  - `npm start`
  - `npm run build`
  - `npm run watch`
  - `npm test`

## Notas y gaps

- `features/error/error.routes.ts` existe pero esta vacio (no hay paginas de error).
- Carpetas `components` en `features` y `core/constants` estan vacias.
