import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthSessionService } from '../../../core/services/auth-session.service';
import { CurrentUserService } from '../../../core/services/current-user.service';
import type { UserRole } from '../../../core/interfaces/usuario';

type NavItem = {
  label: string;
  description: string;
  route: string;
};

@Component({
  selector: 'cf-dashboard-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardShellComponent {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly currentUser = inject(CurrentUserService);

  protected readonly isMenuOpen = signal(false);
  protected readonly isProfileMenuOpen = signal(false);
  protected readonly user = computed(() => this.currentUser.getCurrentUser());
  protected readonly roleLabel = computed(() => this.getRoleLabel(this.user()?.rol));
  protected readonly initials = computed(() => this.buildInitials(this.user()?.nombre ?? ''));

  protected readonly navItems = computed<NavItem[]>(() => {
    const role = this.user()?.rol;
    return this.buildNav(role);
  });

  protected toggleMenu(): void {
    this.isMenuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  protected toggleProfileMenu(): void {
    this.isProfileMenuOpen.update((open) => !open);
  }

  protected closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  protected logout(): void {
    this.session.clear();
    this.currentUser.clear();
    this.isProfileMenuOpen.set(false);
    void this.router.navigate(['/auth/login']);
  }

  private buildNav(role?: UserRole): NavItem[] {
    if (role === 'admin') {
      return [
        {
          label: 'Usuarios',
          description: 'Gestion y permisos',
          route: '/dashboard/admin/usuarios'
        },
        {
          label: 'Citas',
          description: 'Seguimiento general',
          route: '/dashboard/admin/citas'
        },
        {
          label: 'Metricas',
          description: 'Indicadores clave',
          route: '/dashboard/admin/metricas'
        }
      ];
    }

    if (role === 'medico') {
      return [
        {
          label: 'Agenda',
          description: 'Citas del dia',
          route: '/dashboard/doctor'
        },
        {
          label: 'Historial clinico',
          description: 'Recetas y seguimiento',
          route: '/dashboard/doctor/historial'
        }
      ];
    }

    if (role === 'paciente') {
      return [
        {
          label: 'Mis citas',
          description: 'Gestiona tus consultas',
          route: '/dashboard/paciente'
        }
      ];
    }

    return [];
  }

  private getRoleLabel(role?: UserRole): string {
    if (role === 'admin') {
      return 'Administrador';
    }
    if (role === 'medico') {
      return 'Medico';
    }
    if (role === 'paciente') {
      return 'Paciente';
    }
    return 'Usuario';
  }

  private buildInitials(nombre: string): string {
    const parts = nombre.trim().split(' ').filter(Boolean);
    const initials = parts.slice(0, 2).map((part) => part[0].toUpperCase());
    return initials.join('') || 'CF';
  }
}
