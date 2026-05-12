import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { CurrentUserService } from '../services/current-user.service';
import type { UserRole } from '../interfaces/usuario';

export const roleGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const currentUser = inject(CurrentUserService);
  const allowedRoles = (route.data?.['roles'] ?? []) as UserRole[];

  if (!allowedRoles.length) {
    return true;
  }

  return currentUser.load().pipe(
    map((user) => {
      if (allowedRoles.includes(user.rol)) {
        return true;
      }

      return router.createUrlTree([`/dashboard/${user.rol}`]);
    }),
    catchError(() => of(router.createUrlTree(['/auth/login'])))
  );
};
