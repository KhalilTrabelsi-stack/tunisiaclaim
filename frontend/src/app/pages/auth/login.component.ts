import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule,
    MatFormFieldModule, MatIconModule, MatInputModule,
  ],
  template: `
    <section class="mx-auto max-w-md px-4 py-10">
      <mat-card class="tc-card">
        <mat-card-content>
          <h1 class="m-0 text-2xl font-extrabold">Connexion</h1>
          <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">Compte gratuit : déposer, commenter, confirmer, suivre des fiches.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-5 space-y-4">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>E-mail</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" required>
              <mat-icon matPrefix>mail</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Mot de passe</mat-label>
              <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" autocomplete="current-password" required>
              <button mat-icon-button matSuffix type="button" (click)="togglePassword()" [attr.aria-label]="hidePassword() ? 'Afficher' : 'Masquer'">
                <mat-icon>{{ hidePassword() ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>
            </mat-form-field>
            @if (error()) { <p class="text-tc-red">{{ error() }}</p> }
            <button mat-raised-button color="primary" type="submit" class="w-full" [disabled]="form.invalid || loading()">
              {{ loading() ? 'Connexion…' : 'Se connecter' }}
            </button>
          </form>

          <p class="mt-4 text-center text-sm">
            Pas encore de compte ? <a routerLink="/auth/register" class="font-semibold text-tc-red">Inscription gratuite</a>
          </p>
          <p class="text-center text-xs text-stone-500">Démo (profil seed backend) : client&#64;demo.tn / demo12345</p>
        </mat-card-content>
      </mat-card>
    </section>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly hidePassword = signal(true);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  togglePassword(): void {
    this.hidePassword.update((v) => !v);
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/account';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e?.error?.message ?? 'Connexion impossible (backend injoignable ?)');
      },
    });
  }
}
