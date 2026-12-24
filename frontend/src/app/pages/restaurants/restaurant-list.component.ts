import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { CUISINE_TYPES, GOVERNORATS } from '../../core/constants/tunisia';
import { Restaurant } from '../../core/models/models';
import { RestaurantService } from '../../core/services/restaurant.service';
import { SeoService } from '../../core/services/seo.service';
import { TranslateModule } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { RestaurantCardComponent } from '../../shared/restaurant-card.component';
import { SkeletonCardsComponent } from '../../shared/skeleton-cards.component';

@Component({
  selector: 'app-restaurant-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule,
    MatPaginatorModule, MatProgressSpinnerModule, MatSelectModule, MatIconModule, RestaurantCardComponent, SkeletonCardsComponent, TranslateModule,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="m-0 text-3xl font-extrabold">{{ 'restaurants.title' | translate }}</h1>
          <p class="mt-1 text-stone-600 dark:text-stone-300">{{ 'restaurants.subtitle' | translate }}</p>
        </div>
        <a mat-stroked-button routerLink="/restaurants/new">+ {{ 'restaurants.addMine' | translate }}</a>
      </div>

      <form [formGroup]="filters" class="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-800 sm:grid-cols-2 lg:grid-cols-4">
        <mat-form-field appearance="outline">
          <mat-label>Rechercher un nom</mat-label>
          <input matInput formControlName="q" placeholder="Ex. Sfax, grillades…">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Gouvernorat</mat-label>
          <mat-select formControlName="ville">
            <mat-option value="">Tous</mat-option>
            @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Type de cuisine</mat-label>
          <mat-select formControlName="cuisine">
            <mat-option value="">Toutes</mat-option>
            @for (c of cuisines; track c) { <mat-option [value]="c">{{ c }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Note minimum</mat-label>
          <mat-select formControlName="minNote">
            <mat-option [value]="">Toutes</mat-option>
            <mat-option [value]="4">4 / 5 et +</mat-option>
            <mat-option [value]="3">3 / 5 et +</mat-option>
            <mat-option [value]="2">2 / 5 et +</mat-option>
          </mat-select>
        </mat-form-field>
      </form>

      @if (loading()) {
        <app-skeleton-cards class="mt-6 block"></app-skeleton-cards>
      } @else if (error()) {
        <mat-card class="tc-card mt-6"><mat-card-content>{{ 'common.backendDown' | translate }}</mat-card-content></mat-card>
      } @else if (!restaurants().length) {
        <div class="mt-10 flex flex-col items-center gap-2 text-center">
          <mat-icon class="text-5xl text-stone-300">search_off</mat-icon>
          <p class="text-stone-600 dark:text-stone-300">Aucun restaurant ne correspond à ces filtres.</p>
          <button mat-stroked-button color="primary" (click)="resetFilters()">Réinitialiser les filtres</button>
        </div>
      } @else {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (r of restaurants(); track r.id) { <app-restaurant-card [restaurant]="r"></app-restaurant-card> }
        </div>
        <mat-paginator
          class="mt-6 rounded-xl"
          [length]="total()"
          [pageSize]="pageSize()"
          [pageIndex]="page()"
          [pageSizeOptions]="[12, 24, 48]"
          (page)="onPage($event)"
          aria-label="Pagination restaurants">
        </mat-paginator>
      }
    </section>
  `,
})
export class RestaurantListComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly restaurantService = inject(RestaurantService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);
  private sub?: Subscription;

  readonly guvernorats = GOVERNORATS;
  readonly cuisines = CUISINE_TYPES;

  readonly filters = this.fb.nonNullable.group({
    q: [''],
    ville: [''],
    cuisine: [''],
    minNote: [''] as unknown as number | '',
  });

  readonly restaurants = signal<Restaurant[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly pageSize = signal(12);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.seo.setGeneric('Restaurants en Tunisie', 'Notes moyennes et réclamations publiques sur les restaurants tunisiens, par gouvernorat et type de cuisine.');
    const q = this.route.snapshot.queryParamMap.get('q');
    const ville = this.route.snapshot.queryParamMap.get('ville');
    if (q || ville) this.filters.patchValue({ q: q ?? '', ville: ville ?? '' }, { emitEvent: false });

    this.load();
    this.sub = this.filters.valueChanges.pipe(debounceTime(400), distinctUntilChanged()).subscribe(() => {
      this.page.set(0);
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  resetFilters(): void {
    this.filters.reset({ q: '', ville: '', cuisine: '', minNote: '' });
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
    this.restaurantService.search({
      q: f.q || undefined,
      ville: f.ville || undefined,
      cuisine: f.cuisine || undefined,
      minNote: f.minNote === '' ? undefined : Number(f.minNote),
      page: this.page(),
      size: this.pageSize(),
    }).subscribe({
      next: (page) => { this.restaurants.set(page.content); this.total.set(page.totalElements); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }
}
