import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { Complaint } from '../../core/models/models';
import { ComplaintService } from '../../core/services/complaint.service';
import { restaurantCategoryLabel } from '../../core/constants/tunisia';

/** Modération de base (Étape 4) — dashboard admin complet : Étape 7. */
@Component({
  selector: 'app-moderation',
  standalone: true,
  imports: [
    DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule,
    MatFormFieldModule, MatInputModule, MatProgressSpinnerModule,
  ],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">Modération — en attente</h1>
      <p class="text-stone-600 dark:text-stone-300">Publie, résous ou rejette (avec motif) chaque réclamation. L'auteur est notifié.</p>

      @if (loading()) {
        <div class="flex justify-center py-12"><mat-spinner></mat-spinner></div>
      } @else if (!pending().length) {
        <p class="mt-6 text-stone-600 dark:text-stone-300">File vide — toutes les réclamations sont traitées. 🎉</p>
      } @else {
        <div class="mt-6 space-y-4">
          @for (c of pending(); track c.id) {
            <mat-card class="tc-card">
              <mat-card-content>
                <p class="font-bold">
                  <a [routerLink]="['/complaints', c.id]" class="hover:text-tc-red">{{ c.restaurantNom ?? c.vendorNom }}</a>
                  <span class="ms-2 text-sm font-normal text-stone-500">
                    {{ restaurantCategoryLabel(c.categorieResto) }} · note {{ c.note }}/5 · {{ c.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                    · {{ c.auteurPrenom }} {{ c.auteurNom }}
                  </span>
                </p>
                <p class="mt-1 whitespace-pre-line text-sm">{{ c.description }}</p>
                @if (c.photoUrls.length) {
                  <p class="text-xs text-stone-500">{{ c.photoUrls.length }} photo(s) jointe(s) — visibles sur la page détail.</p>
                }
                <form [formGroup]="motifFor(c.id)" class="mt-3 space-y-3">
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Motif (obligatoire si rejet)</mat-label>
                    <input matInput formControlName="motif">
                  </mat-form-field>
                  <div class="flex flex-wrap gap-2">
                    <button mat-raised-button color="primary" (click)="moderate(c, 'PUBLIEE')">Publier</button>
                    <button mat-stroked-button (click)="moderate(c, 'RESOLUE')">Marquer résolue</button>
                    <button mat-stroked-button color="warn" (click)="moderate(c, 'REJETEE')">Rejeter</button>
                  </div>
                </form>
              </mat-card-content>
            </mat-card>
          }
        </div>
      }
    </section>
  `,
})
export class ModerationComponent implements OnInit {
  private readonly complaintService = inject(ComplaintService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly pending = signal<Complaint[]>([]);
  private readonly motifForms = new Map<string, FormGroup<{ motif: FormControl<string> }>>();

  restaurantCategoryLabel(value: Complaint['categorieResto']): string {
    return restaurantCategoryLabel(value);
  }

  ngOnInit(): void {
    this.load();
  }

  motifFor(id: string) {
    if (!this.motifForms.has(id)) {
      this.motifForms.set(id, this.fb.nonNullable.group({ motif: [''] }));
    }
    return this.motifForms.get(id)!;
  }

  moderate(c: Complaint, statut: 'PUBLIEE' | 'RESOLUE' | 'REJETEE'): void {
    const motif = this.motifFor(c.id).getRawValue().motif.trim() || undefined;
    if (statut === 'REJETEE' && !motif) {
      this.snackBar.open('Un motif est obligatoire pour rejeter', 'OK', { duration: 2500 });
      return;
    }
    this.complaintService.moderate(c.id, statut, motif).subscribe({
      next: () => {
        this.snackBar.open(`Réclamation ${statut.toLowerCase()}`, 'OK', { duration: 2000 });
        this.load();
      },
      error: () => this.snackBar.open('Modération impossible', 'OK', { duration: 2000 }),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.complaintService.pendingModeration(0, 50).subscribe({
      next: (p) => { this.pending.set(p.content); this.loading.set(false); },
      error: () => { this.pending.set([]); this.loading.set(false); },
    });
  }
}
