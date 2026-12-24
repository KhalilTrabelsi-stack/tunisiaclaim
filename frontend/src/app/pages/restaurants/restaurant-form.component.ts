import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CUISINE_TYPES, GOVERNORATS } from '../../core/constants/tunisia';
import { RestaurantService } from '../../core/services/restaurant.service';

@Component({
  selector: 'app-restaurant-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">Créer la fiche de mon restaurant</h1>
      <p class="text-stone-600 dark:text-stone-300">Compte VENDEUR : tu deviens propriétaire de la fiche et pourras répondre officiellement aux réclamations.</p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nom du restaurant *</mat-label>
          <input matInput formControlName="nom" required>
          @if (form.controls.nom.touched && form.controls.nom.invalid) { <mat-error>Nom requis (150 caractères max)</mat-error> }
        </mat-form-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <mat-form-field appearance="outline">
            <mat-label>Gouvernorat *</mat-label>
            <mat-select formControlName="ville">
              @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Type de cuisine</mat-label>
            <mat-select formControlName="cuisineType">
              <mat-option value="">—</mat-option>
              @for (c of cuisines; track c) { <mat-option [value]="c">{{ c }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Adresse</mat-label>
            <input matInput formControlName="adresse">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Téléphone</mat-label>
            <input matInput formControlName="telephone" placeholder="+216 …">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Latitude (optionnel)</mat-label>
            <input matInput type="number" step="any" formControlName="latitude">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Longitude (optionnel)</mat-label>
            <input matInput type="number" step="any" formControlName="longitude">
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Horaires (texte libre, ex. lun-sam 09:00-23:00)</mat-label>
          <input matInput formControlName="horaires">
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>URL photo (optionnel)</mat-label>
          <input matInput formControlName="photoUrl">
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Description</mat-label>
          <textarea matInput rows="4" formControlName="description"></textarea>
        </mat-form-field>

        @if (formError()) { <p class="text-tc-red">{{ formError() }}</p> }
        <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Enregistrement…' : 'Créer la fiche' }}
        </button>
      </form>
    </section>
  `,
  styles: ['mat-form-field { width: 100%; }'],
})
export class RestaurantFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly restaurantService = inject(RestaurantService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly guvernorats = GOVERNORATS;
  readonly cuisines = CUISINE_TYPES;
  readonly formError = signal('');
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(150)]],
    ville: ['Tunis', Validators.required],
    cuisineType: [''],
    adresse: [''],
    telephone: [''],
    latitude: [null as number | null],
    longitude: [null as number | null],
    horaires: [''],
    photoUrl: [''],
    description: [''],
  });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.formError.set('');
    const v = this.form.getRawValue();
    this.restaurantService.create({
      nom: v.nom, ville: v.ville, cuisineType: v.cuisineType || undefined,
      adresse: v.adresse || undefined, telephone: v.telephone || undefined,
      latitude: v.latitude ?? undefined, longitude: v.longitude ?? undefined,
      horairesJson: v.horaires ? { horaires: v.horaires } : undefined,
      photoUrl: v.photoUrl || undefined, description: v.description || undefined,
    }).subscribe({
      next: (r) => {
        this.snackBar.open('Restaurant créé', 'OK', { duration: 2500 });
        void this.router.navigate(['/restaurants', r.id]);
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(e?.error?.message ?? 'Création impossible (backend injoignable ?)');
      },
    });
  }
}
