import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

const KEY = 'tc_demo_mode';

/**
 * Mode démo : données fictives servies par l'interceptor (aucun backend requis),
 * pour prévisualiser toutes les fonctionnalités. Activé par défaut dans ce build
 * de prévisualisation (environments.demoFallback) ; désactivable via le bouton
 * « Démo » du header (préférence persistée). À désactiver en production réelle
 * (environment.demoFallback = false) une fois le backend déployé.
 */
@Injectable({ providedIn: 'root' })
export class DemoModeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);

  readonly enabled = signal<boolean>(this.initialValue());

  private initialValue(): boolean {
    if (!this.isBrowser) return environment.demoFallback === true;
    const saved = this.document.defaultView?.localStorage.getItem(KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
    return environment.demoFallback === true;
  }

  /** Active/coupe le mode démo puis recharge la page pour repartir sur un état propre. */
  toggle(): void {
    const next = !this.enabled();
    this.enabled.set(next);
    if (this.isBrowser) {
      this.document.defaultView?.localStorage.setItem(KEY, next ? '1' : '0');
      this.document.defaultView?.location.reload();
    }
  }
}
