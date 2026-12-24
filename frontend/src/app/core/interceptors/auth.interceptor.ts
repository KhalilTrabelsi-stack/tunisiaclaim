import { isPlatformBrowser } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { TokenStore } from '../services/token-store.service';

/**
 * - Navigateur : ajoute le Bearer JWT.
 * - Serveur SSR : les URLs relatives (/api/v1…) sont impossibles pour fetch → rewrite vers
 *   `environment.serverApiUrl` (backend joignable depuis le processus Node SSR).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const token = inject(TokenStore).get();

  let request = req;
  if (!isBrowser && req.url.startsWith('/api/')) {
    request = req.clone({ url: environment.serverApiUrl + req.url.slice('/api/v1'.length) });
  }
  if (!token || !request.url.includes('/api/')) {
    return next(request);
  }
  return next(request.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
    withCredentials: true,
  }));
};
