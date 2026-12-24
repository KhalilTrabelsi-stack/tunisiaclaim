import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GOVERNORATS, VENDOR_PLATEFORMES } from '../../core/constants/tunisia';
import { VendorService } from '../../core/services/vendor.service';

@Component({
  selector: 'app-vendor-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">Créer la fiche de ma boutique</h1>
      <p class="text-stone-600 dark:text-stone-300">Compte VENDEUR : tu deviens propriétaire de la fiche, tu pourras répondre officiellement et demander le badge Vérifié.</p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nom de la page / du site / de la boutique *</mat-label>
          <input matInput formControlName="nom" required>
          @if (form.controls.nom.touched && form.controls.nom.invalid) { <mat-error>Nom requis (150 caractères max)</mat-error> }
        </mat-form-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <mat-form-field appearance="outline">
            <mat-label>Plateforme *</mat-label>
            <mat-select formControlName="plateforme">
              @for (p of plateformes; track p.value) { <mat-option [value]="p.value">{{ p.label }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Ville</mat-label>
            <mat-select formControlName="ville">
              <mat-option value="">—</mat-option>
              @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
            </mat-select>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>URL publique (page Facebook, site web…)</mat-label>
          <input matInput formControlName="url" placeholder="https://www.facebook.com/ma-boutique">
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>URL logo/photo (optionnel)</mat-label>
          <input matInput formControlName="photoUrl">
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Description</mat-label>
          <textarea matInput rows="4" formControlName="description"></textarea>
        </mat-form-field>

        @if (formError()) { <p class="text-tc-red">{{ formError() }}</p> }
        <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Enregistrement…' : 'Créer la fiche vendeur' }}
        </button>
      </form>
    </section>
  `,
})
export class VendorFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly vendorService = inject(VendorService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly plateformes = VENDOR_PLATEFORMES;
  readonly guvernorats = GOVERNORATS;
  readonly formError = signal('');
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(150)]],
    plateforme: ['SITE_WEB', Validators.required],
    ville: [''],
    url: [''],
    photoUrl: [''],
    description: [''],
  });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.formError.set('');
    const v = this.form.getRawValue();
    this.vendorService.create({
      nom: v.nom,
      plateforme: v.plateforme as never,
      ville: v.ville || undefined,
      url: v.url || undefined,
      photoUrl: v.photoUrl || undefined,
      description: v.description || undefined,
    }).subscribe({
      next: (vendor) => {
        this.snackBar.open('Fiche vendeur créée', 'OK', { duration: 2500 });
        void this.router.navigate(['/vendors', vendor.id]);
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(e?.error?.message ?? 'Création impossible (backend injoignable ?)');
      },
    });
  }
}
