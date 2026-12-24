import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { PAYMENT_METHODS, PRODUCT_CATEGORIES, RESTAURANT_CATEGORIES } from '../../core/constants/tunisia';
import { Complaint } from '../../core/models/models';
import { ComplaintService } from '../../core/services/complaint.service';
import { SeoService } from '../../core/services/seo.service';
import { TranslateModule } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { SkeletonCardsComponent } from '../../shared/skeleton-cards.component';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';

@Component({
  selector: 'app-complaint-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule,
    MatInputModule, MatPaginatorModule, MatProgressSpinnerModule, MatSelectModule, MatIconModule, ComplaintCardComponent, SkeletonCardsComponent, TranslateModule,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="m-0 text-3xl font-extrabold">{{ 'complaints.title' | translate }}</h1>
          <p class="mt-1 text-stone-600 dark:text-stone-300">{{ 'complaints.subtitle' | translate }}</p>
        </div>
        <a mat-raised-button color="primary" routerLink="/complaints/new">+ Déposer une réclamation</a>
      </div>

      <form [formGroup]="filters" class="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-800 sm:grid-cols-2 lg:grid-cols-5">
        <mat-form-field appearance="outline">
          <mat-label>Recherche (mots-clés)</mat-label>
          <input matInput formControlName="q" placeholder="Ex. hygiène, Sfax…">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Catégorie (restaurant)</mat-label>
          <mat-select formControlName="categorieResto">
            <mat-option value="">Toutes</mat-option>
            @for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">
            <mat-option value="">Tous</mat-option>
            <mat-option value="RESTAURANT">Restaurant</mat-option>
            <mat-option value="PRODUIT">Produit en ligne</mat-option>
          </mat-select>
        </mat-form-field>
        @if (filters.controls.type.value === 'PRODUIT') {
          <mat-form-field appearance="outline">
            <mat-label>Catégorie (produit)</mat-label>
            <mat-select formControlName="categorieProduit">
              <mat-option value="">Toutes</mat-option>
              @for (c of productCategories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Mode de paiement</mat-label>
            <mat-select formControlName="modePaiement">
              <mat-option value="">Tous</mat-option>
              @for (m of paymentMethods; track m.value) { <mat-option [value]="m.value">{{ m.label }}</mat-option> }
            </mat-select>
          </mat-form-field>
        }
      </form>

      @if (loading()) {
        <app-skeleton-cards class="mt-6 block"></app-skeleton-cards>
      } @else if (error()) {
        <mat-card class="tc-card mt-6"><mat-card-content>{{ 'common.backendDown' | translate }}</mat-card-content></mat-card>
      } @else if (!complaints().length) {
        <div class="mt-10 flex flex-col items-center gap-2 text-center">
          <mat-icon class="text-5xl text-stone-300">search_off</mat-icon>
          <p class="text-stone-600 dark:text-stone-300">Aucune réclamation publiée pour ces critères.</p>
          <button mat-stroked-button color="primary" (click)="resetFilters()">Réinitialiser les filtres</button>
        </div>
      } @else {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (c of complaints(); track c.id) { <app-complaint-card [complaint]="c"></app-complaint-card> }
        </div>
        <mat-paginator class="mt-6 rounded-xl" [length]="total()" [pageSize]="pageSize()" [pageIndex]="page()"
          [pageSizeOptions]="[12, 24, 48]" (page)="onPage($event)" aria-label="Pagination réclamations"></mat-paginator>
      }
    </section>
  `,
})
export class ComplaintListComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly complaintService = inject(ComplaintService);
  private readonly seo = inject(SeoService);
  private sub?: Subscription;

  readonly categories = RESTAURANT_CATEGORIES;
  readonly productCategories = PRODUCT_CATEGORIES;
  readonly paymentMethods = PAYMENT_METHODS;
  readonly filters = this.fb.nonNullable.group({
    q: [''],
    categorieResto: [''],
    categorieProduit: [''],
    modePaiement: [''],
    type: [''],
  });

  readonly complaints = signal<Complaint[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly pageSize = signal(12);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.seo.setGeneric('Réclamations publiques', 'Toutes les réclamations publiques modérées sur les restaurants et produits achetés en ligne en Tunisie.');
    this.load();
    this.sub = this.filters.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page.set(0); this.load(); });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  resetFilters(): void {
    this.filters.reset({ q: '', categorieResto: '', categorieProduit: '', modePaiement: '', type: '' });
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(false);
    const f = this.filters.getRawValue();
    this.complaintService.search({
      type: f.type || undefined,
      q: f.q || undefined,
      categorieResto: f.type === 'PRODUIT' ? undefined : (f.categorieResto || undefined),
      categorieProduit: f.type === 'PRODUIT' ? (f.categorieProduit || undefined) : undefined,
      modePaiement: f.type === 'PRODUIT' ? (f.modePaiement || undefined) : undefined,
      page: this.page(),
      size: this.pageSize(),
    }).subscribe({
      next: (p) => { this.complaints.set(p.content); this.total.set(p.totalElements); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }
}
