import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Router } from '@angular/router';

import { CurrentUserService } from '../../../core/services/current-user.service';
import type { UserRole } from '../../../core/interfaces/usuario';

@Component({
  selector: 'cf-dashboard-home',
  template: '<p class="text-sm text-slate-500">Redirigiendo...</p>',
  styleUrl: './dashboard-home.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardHomePageComponent {
  private readonly currentUser = inject(CurrentUserService);
  private readonly router = inject(Router);

  private readonly role = computed(() => this.currentUser.getCurrentUser()?.rol ?? null);

  private readonly redirectEffect = effect(() => {
    const role = this.role();
    if (!role) {
      return;
    }

    void this.router.navigate([this.getRoleRoute(role)]);
  });

  private getRoleRoute(role: UserRole): string {
    if (role === 'medico') {
      return '/dashboard/doctor';
    }

    if (role === 'admin') {
      return '/dashboard/admin';
    }

    return '/dashboard/paciente';
  }
}
