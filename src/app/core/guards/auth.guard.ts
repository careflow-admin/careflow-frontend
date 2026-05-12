import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { AuthStorageService } from '../services/auth-storage.service';
import { CurrentUserService } from '../services/current-user.service';

export const authGuard: CanActivateFn = () => {
  const storage = inject(AuthStorageService);
  const router = inject(Router);
  const currentUser = inject(CurrentUserService);

  if (!storage.getAccessToken()) {
    return router.createUrlTree(['/auth/login']);
  }

  return currentUser.load().pipe(
    map(() => true),
    catchError(() => of(router.createUrlTree(['/auth/login'])))
  );
};
