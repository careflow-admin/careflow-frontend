import { Routes } from '@angular/router';

import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';
import { DashboardShellComponent } from './layout/dashboard-shell.component';
import { DashboardHomePageComponent } from './pages/dashboard-home.page';
import { AdminDashboardPageComponent } from './pages/admin-dashboard.page';
import { AdminUsuariosPageComponent } from './pages/admin-usuarios.page';
import { AdminCitasPageComponent } from './pages/admin-citas.page';
import { AdminMetricasPageComponent } from './pages/admin-metricas.page';
import { DoctorDashboardPageComponent } from './pages/doctor-dashboard.page';
import { DoctorHistorialPageComponent } from './pages/doctor-historial.page';
import { PacienteDashboardPageComponent } from './pages/paciente-dashboard.page';

export const routes: Routes = [
	{
		path: '',
		component: DashboardShellComponent,
		canActivate: [authGuard],
		children: [
			{
				path: '',
				component: DashboardHomePageComponent
			},
			{
				path: 'paciente',
				component: PacienteDashboardPageComponent,
				canActivate: [roleGuard],
				data: { roles: ['paciente'] }
			},
			{
				path: 'doctor',
				component: DoctorDashboardPageComponent,
				canActivate: [roleGuard],
				data: { roles: ['medico'] }
			},
			{
				path: 'doctor/historial',
				component: DoctorHistorialPageComponent,
				canActivate: [roleGuard],
				data: { roles: ['medico'] }
			},
			{
				path: 'admin',
				component: AdminDashboardPageComponent,
				canActivate: [roleGuard],
				data: { roles: ['admin'] },
				children: [
					{
						path: '',
						pathMatch: 'full',
						redirectTo: 'usuarios'
					},
					{
						path: 'usuarios',
						component: AdminUsuariosPageComponent
					},
					{
						path: 'citas',
						component: AdminCitasPageComponent
					},
					{
						path: 'metricas',
						component: AdminMetricasPageComponent
					}
				]
			}
		]
	}
];
