import { HttpClient, provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { demoApiInterceptor } from './core/demo/demo-api.interceptor';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import ar from '../assets/i18n/ar.json';
import en from '../assets/i18n/en.json';
import fr from '../assets/i18n/fr.json';

/** Traductions bundlées : fallback indispensable côté SSR (pas d'URL relative pour fetch). */
const BUNDLED: Record<string, Record<string, unknown>> = { fr, en, ar };

/** Charge ./assets/i18n/<lang>.json sans dépendance @ngx-translate/http-loader. */
class JsonTranslationLoader implements TranslateLoader {
  constructor(private readonly http: HttpClient) {}

  getTranslation(lang: string): Observable<Record<string, unknown>> {
    return this.http
      .get<Record<string, unknown>>(`./assets/i18n/${lang}.json`)
      .pipe(catchError(() => of(BUNDLED[lang] ?? BUNDLED['fr'])));
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideAnimations(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, demoApiInterceptor])),
    importProvidersFrom(
      TranslateModule.forRoot({
        defaultLanguage: 'fr',
        loader: {
          provide: TranslateLoader,
          useFactory: (http: HttpClient) => new JsonTranslationLoader(http),
          deps: [HttpClient],
        },
      }),
    ), provideClientHydration(),
  ],
};
