import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }
  // Session peut-être encore valide via cookie refresh (rechargement de page).
  return auth.restoreSession().pipe(
    map((ok) => (ok ? true : router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } }))),
    catchError(() => of(router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } }))),
  );
};

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const allowed = (route.data['roles'] ?? []) as string[];

  const check = (): boolean | UrlTree =>
    auth.currentUser() && allowed.includes(auth.currentUser()!.role)
      ? true
      : router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });

  if (auth.isLoggedIn()) {
    return check();
  }
  return auth.restoreSession().pipe(map(() => check()));
};
