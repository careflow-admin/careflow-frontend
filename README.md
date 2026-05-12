# CareFlow Frontend

Aplicacion web para la gestion clinica de CareFlow. Cubre autenticacion, agenda de citas y paneles por rol (admin, medico, paciente). Construida con Angular 21 en modo standalone, RxJS y Tailwind CSS.

## Tabla de contenidos

- Vision general
- Funcionalidad por rol
- Flujos de autenticacion
- Ruteo
- Integracion API
- Modelos de datos
- Estado y patrones de UI
- Estilos y branding
- Configuracion
- Scripts
- Estructura del proyecto
- Notas y pendientes

## Vision general

- Single Page App en Angular standalone (sin NgModules).
- Navegacion por rutas con guards de autenticacion y rol.
- Sesion con tokens Bearer en localStorage.
- Dashboards especificos por rol con tablas, filtros y acciones.
- Flujo de registro y recuperacion con OTP.

## Funcionalidad por rol

### Admin

- Gestion de usuarios (crear, editar, eliminar).
- Listado de citas global con filtro por fecha.
- Paginacion en usuarios y citas.

### Medico

- Agenda de citas asignadas.
- Confirmar o rechazar citas pendientes.
- Filtro por fecha y paginacion.

### Paciente

- Ver citas propias y cancelarlas si estan en estado pendiente.
- Crear citas: seleccion de especialidad, medico y horario disponible.
- Calendario de 30 dias y slots de 30 minutos segun disponibilidad.

## Flujos de autenticacion

- Login con identificacion + contrasena.
- Registro con validacion de identificacion, envio de OTP y verificacion.
- Recuperacion con validacion de identificacion, envio de OTP y verificacion.
- Set password con reglas de complejidad (min 8, mayuscula, minuscula, especial).
- Manejo de errores amigables por codigo HTTP.

## Ruteo

- / -> redireccion a /dashboard
- /auth
	- /auth/login
	- /auth/signup
	- /auth/reset-password
	- /auth/set-password
- /dashboard
	- /dashboard (redirige segun rol)
	- /dashboard/admin
	- /dashboard/doctor
	- /dashboard/paciente

## Integracion API

Base URL configurada en environment.ts / environment.development.ts con `BASE_URL`.

### Auth

- POST /auth/login
- POST /auth/registro/validar
- POST /auth/registro/consulta
- POST /auth/otp/verificar
- POST /auth/otp/set-password
- GET /auth/me

### Usuarios

- GET /usuarios/
- POST /usuarios/
- GET /usuarios/{id}/
- PATCH /usuarios/{id}/
- DELETE /usuarios/{id}/

### Citas

- GET /citas/
- GET /citas/{id}/
- GET /citas/?paciente_id={id}
- GET /citas/?medico_id={id}
- POST /citas/
- PATCH /citas/{id}/
- DELETE /citas/{id}/

### Catalogos y disponibilidad

- GET /especialidades/
- GET /medicos/
- GET /horarios/medico/{id}/disponibilidad/

Notas:

- La app usa dos estilos de data-access: HttpClient con interceptor de auth y un ApiClientService basado en fetch para auth.
- Si la API responde 401, se limpia la sesion y se redirige a /auth/login.

## Modelos de datos

- Usuario: id, nombre, correo, rol (admin | medico | paciente), activo.
- Medico: id_medico / id_usuario, especialidad.
- Especialidad: id, nombre.
- Cita: paciente_id, medico_id, fecha, hora, estado (pendiente, confirmada, cancelada, rechazada).
- HorarioDisponibilidad: dia, hora_inicio, hora_fin.
- Auth: tokens, usuario, payloads OTP.

## Estado y patrones de UI

- Signals + computed para estado local.
- rxResource para peticiones y estados de carga.
- Formularios reactivos con validaciones.
- Shells (auth y dashboard) con navegacion y menus.
- Paginacion simple en memoria.

## Estilos y branding

- Tailwind CSS 4 via `@import 'tailwindcss'`.
- Tipografias: Instrument Sans y Space Grotesk.
- Tokens globales en :root (primary, secondary, accent, etc).
- Componentes base: .cf-input, .cf-btn-primary, .cf-btn-ghost, .cf-link.

## Configuracion

- src/environments/environment.ts
- src/environments/environment.development.ts

`BASE_URL` apunta al backend (por defecto http://localhost:8000).

## Scripts

```bash
npm start
npm run build
npm run watch
npm test
```

## Estructura del proyecto

```
src/
	app/
		core/
			guards/
			interceptors/
			interfaces/
			services/
		features/
			auth/
			dashboard/
			error/
	environments/
	styles.css
```

## Notas y pendientes

- features/error esta presente pero sin rutas ni paginas definidas.
- Carpeta core/constants y las carpetas components en features estan vacias (reservadas).
- No hay configuracion de e2e en el repo.
