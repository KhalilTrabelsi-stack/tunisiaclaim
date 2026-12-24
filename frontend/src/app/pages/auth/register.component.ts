import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { GOVERNORATS } from '../../core/constants/tunisia';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule,
  ],
  template: `
    <section class="mx-auto max-w-md px-4 py-10">
      <mat-card class="tc-card">
        <mat-card-content>
          <h1 class="m-0 text-2xl font-extrabold">Inscription gratuite</h1>
          <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">Client : déposer et suivre des réclamations. Vendeur : gérer ta fiche et répondre officiellement.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-5 space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <mat-form-field appearance="outline">
                <mat-label>Prénom *</mat-label>
                <input matInput formControlName="prenom" required>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Nom *</mat-label>
                <input matInput formControlName="nom" required>
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>E-mail *</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" required>
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Mot de passe * (8 min.)</mat-label>
              <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" autocomplete="new-password" required>
              <button mat-icon-button matSuffix type="button" (click)="togglePassword()" aria-label="Afficher/masquer">
                <mat-icon>{{ hidePassword() ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <mat-error>8 caractères minimum</mat-error>
              }
            </mat-form-field>
            <div class="grid grid-cols-2 gap-3">
              <mat-form-field appearance="outline">
                <mat-label>Ville</mat-label>
                <mat-select formControlName="ville">
                  <mat-option value="">—</mat-option>
                  @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Je suis…</mat-label>
                <mat-select formControlName="role">
                  <mat-option value="CLIENT">Client</mat-option>
                  <mat-option value="VENDEUR">Vendeur / Restaurateur</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            @if (error()) { <p class="text-tc-red">{{ error() }}</p> }
            <button mat-raised-button color="primary" type="submit" class="w-full" [disabled]="form.invalid || loading()">
              {{ loading() ? 'Création…' : 'Créer mon compte' }}
            </button>
          </form>

          <p class="mt-4 text-center text-sm">
            Déjà un compte ? <a routerLink="/auth/login" class="font-semibold text-tc-red">Se connecter</a>
          </p>
        </mat-card-content>
      </mat-card>
    </section>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly guvernorats = GOVERNORATS;
  readonly hidePassword = signal(true);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(80)]],
    nom: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    ville: [''],
    role: ['CLIENT'],
  });

  togglePassword(): void {
    this.hidePassword.update((v) => !v);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    this.auth.register({
      prenom: v.prenom, nom: v.nom, email: v.email, password: v.password,
      ville: v.ville || undefined,
      role: v.role === 'VENDEUR' ? 'VENDEUR' : 'CLIENT',
    }).subscribe({
      next: () => void this.router.navigateByUrl('/account'),
      error: (e) => {
        this.loading.set(false);
        this.error.set(e?.error?.message ?? 'Inscription impossible (backend injoignable ?)');
      },
    });
  }
}
