import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { AccountService } from './core/services/account.service';
import { AuthService } from './core/services/auth.service';
import { DemoModeService } from './core/services/demo-mode.service';
import { Lang, PreferencesService } from './core/services/preferences.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatBadgeModule, MatTooltipModule, TranslateModule],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly demo = inject(DemoModeService);
  readonly prefs = inject(PreferencesService);
  private readonly accountService = inject(AccountService);
  private readonly router = inject(Router);

  readonly unreadCount = signal(0);
  readonly year = new Date().getFullYear();

  private static readonly LANGS: Lang[] = ['fr', 'en', 'ar'];
  readonly langs = AppComponent.LANGS;

  ngOnInit(): void {
    this.auth.restoreSession().subscribe((ok) => {
      if (ok) this.loadUnreadCount();
    });
  }

  setLang(lang: Lang): void {
    this.prefs.setLang(lang);
  }

  toggleTheme(): void {
    this.prefs.toggleTheme();
  }

  loadUnreadCount(): void {
    if (!this.auth.isLoggedIn()) return;
    this.accountService.unreadCount().subscribe({
      next: (r) => this.unreadCount.set(r.unread),
      error: () => this.unreadCount.set(0),
    });
  }

  logout(): void {
    this.auth.logout();
    this.unreadCount.set(0);
    void this.router.navigateByUrl('/');
  }

  get initials(): string {
    const u = this.auth.currentUser();
    return u ? `${u.prenom?.charAt(0) ?? ''}${u.nom?.charAt(0) ?? ''}`.toUpperCase() : '';
  }

  get isAdmin(): boolean {
    return this.auth.currentUser()?.role === 'ADMIN';
  }
}
