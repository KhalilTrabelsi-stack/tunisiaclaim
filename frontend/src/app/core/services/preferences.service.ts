import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Lang = 'fr' | 'en' | 'ar';

/** Langue (AR/FR/EN + RTL) et thème clair/sombre — SSR-safe (aucun accès navigateur côté serveur). */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly lang = signal<Lang>('fr');
  readonly dark = signal(false);

  constructor(private readonly translate: TranslateService) {
    this.translate.addLangs(['fr', 'en', 'ar']);
    this.translate.setDefaultLang('fr');
    const savedLang = this.isBrowser
      ? ((localStorage.getItem('tc_lang') as Lang) || 'fr')
      : 'fr';
    // Sombre premium par défaut (préférence utilisateur prioritaire ensuite)
    const savedTheme = this.isBrowser
      ? (localStorage.getItem('tc_theme') ? localStorage.getItem('tc_theme') === 'dark' : true)
      : true;
    this.applyLang(savedLang);
    this.applyTheme(savedTheme);
  }

  setLang(lang: Lang): void {
    this.applyLang(lang);
  }

  toggleTheme(): void {
    this.applyTheme(!this.dark());
  }

  private applyLang(lang: Lang): void {
    this.lang.set(lang);
    this.translate.use(lang);
    if (!this.isBrowser) return;
    localStorage.setItem('tc_lang', lang);
    const html = this.document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  private applyTheme(dark: boolean): void {
    this.dark.set(dark);
    if (!this.isBrowser) return;
    localStorage.setItem('tc_theme', dark ? 'dark' : 'light');
    this.document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
    this.document.body.classList.add('mat-app-background');
  }
}
