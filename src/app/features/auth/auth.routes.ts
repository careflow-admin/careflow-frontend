import { Routes } from '@angular/router';

import { AuthShellComponent } from './layout/auth-shell.component';
import { LoginPageComponent } from './pages/login/login.page';
import { ResetPasswordPageComponent } from './pages/reset-password/reset-password.page';
import { SetPasswordPageComponent } from './pages/set-password/set-password.page';
import { SignupPageComponent } from './pages/signup/signup.page';

export const routes: Routes = [
	{
		path: '',
		component: AuthShellComponent,
		children: [
			{
				path: '',
				pathMatch: 'full',
				redirectTo: 'login'
			},
			{
				path: 'login',
				component: LoginPageComponent
			},
			{
				path: 'signup',
				component: SignupPageComponent
			},
			{
				path: 'reset-password',
				component: ResetPasswordPageComponent
			},
			{
				path: 'set-password',
				component: SetPasswordPageComponent
			}
		]
	}
];
