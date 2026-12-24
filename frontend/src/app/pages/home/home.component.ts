import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { Complaint, Restaurant } from '../../core/models/models';
import { ComplaintService } from '../../core/services/complaint.service';
import { RestaurantService } from '../../core/services/restaurant.service';
import { SeoService } from '../../core/services/seo.service';
import { StatsService } from '../../core/services/stats.service';
import { SkeletonCardsComponent } from '../../shared/skeleton-cards.component';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';
import { RestaurantCardComponent } from '../../shared/restaurant-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatProgressSpinnerModule, TranslateModule,
    RouterLink, ComplaintCardComponent, RestaurantCardComponent, SkeletonCardsComponent,
  ],
  template: `
    <section class="hero-pattern bg-tc-beige dark:bg-stone-900">
      <div class="mx-auto max-w-6xl px-4 py-10 text-center sm:py-14">
        <h1 class="mx-auto max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">{{ 'home.heroTitle' | translate }}</h1>
        <p class="mx-auto mt-4 max-w-2xl text-base text-stone-700 dark:text-stone-200 sm:text-lg">{{ 'home.heroSubtitle' | translate }}</p>
        <form class="mx-auto mt-6 flex max-w-xl gap-2" (ngSubmit)="goSearch()">
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>{{ 'home.searchPlaceholder' | translate }}</mat-label>
            <input matInput [formControl]="query" autocomplete="off">
            <mat-icon matPrefix>search</mat-icon>
          </mat-form-field>
          <button mat-raised-button color="primary" type="submit" class="h-14">{{ 'common.search' | translate }}</button>
        </form>
        <div class="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-stone-600 dark:text-stone-300">
          <span>Recherches populaires :</span>
          @for (term of suggestions; track term) {
            <button mat-stroked-button type="button" (click)="goSearchTerm(term)" class="!h-8 !px-3 text-xs">{{ term }}</button>
          }
        </div>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a mat-raised-button color="primary" routerLink="/complaints/new">{{ 'nav.fileComplaint' | translate }}</a>
          <a mat-stroked-button routerLink="/complaints">{{ 'home.viewComplaints' | translate }}</a>
        </div>
        <div class="mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-stone-700 dark:text-stone-200">
          <span class="flex items-center gap-1.5"><mat-icon class="text-base text-tc-red">visibility</mat-icon> 100 % public, même sans compte</span>
          <span class="flex items-center gap-1.5"><mat-icon class="text-base text-tc-red">verified_user</mat-icon> Modération avant publication</span>
          <span class="flex items-center gap-1.5"><mat-icon class="text-base text-tc-red">place</mat-icon> 24 gouvernorats couverts</span>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        @for (s of stats(); track s.label) {
          <mat-card class="tc-card text-center">
            <mat-card-content>
              <p class="m-0 text-3xl font-extrabold text-tc-red">{{ s.value }}</p>
              <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">{{ s.label | translate }}</p>
            </mat-card-content>
          </mat-card>
        }
      </div>

      @if (loading()) {
        <app-skeleton-cards class="mt-8 block"></app-skeleton-cards>
      } @else if (error()) {
        <mat-card class="tc-card mt-8 border-l-4 !border-l-tc-red">
          <mat-card-content>
            <p class="font-semibold">{{ 'home.backendDown' | translate }}</p>
            <p class="text-sm">{{ 'home.backendDownDetail' | translate }}</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <h2 class="mt-10 text-2xl font-bold">{{ 'home.latestComplaints' | translate }}</h2>
        @if (complaints().length) {
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (c of complaints(); track c.id) { <app-complaint-card [complaint]="c"></app-complaint-card> }
          </div>
        } @else {
          <p class="mt-3 text-stone-600 dark:text-stone-300">{{ 'home.noComplaintsYet' | translate }}</p>
        }

        <div class="mt-10 flex items-end justify-between">
          <h2 class="text-2xl font-bold">{{ 'home.topRestaurants' | translate }}</h2>
          <a mat-button color="primary" routerLink="/rankings">{{ 'home.allRankings' | translate }}</a>
        </div>
        @if (topRestaurants().length) {
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (r of topRestaurants(); track r.id) { <app-restaurant-card [restaurant]="r"></app-restaurant-card> }
          </div>
        }
      }
    </section>
  `,
})
export class HomeComponent implements OnInit {
  private readonly restaurantService = inject(RestaurantService);
  private readonly complaintService = inject(ComplaintService);
  private readonly statsService = inject(StatsService);
  private readonly seo = inject(SeoService);
  private readonly router = inject(Router);

  readonly query = new FormControl('');
  readonly suggestions = ['Sfax', 'Tunis', 'Pizza', 'Couscous', 'Instagram'];
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly complaints = signal<Complaint[]>([]);
  readonly topRestaurants = signal<Restaurant[]>([]);
  readonly stats = signal<{ label: string; value: string }[]>([
    { label: 'home.statsComplaints', value: '…' },
    { label: 'home.statsRestaurants', value: '…' },
    { label: 'home.statsGovernorates', value: '24' },
    { label: 'home.statsUsers', value: '…' },
  ]);

  ngOnInit(): void {
    this.seo.setHome();
    this.restaurantService.search({ size: 1 }).subscribe({
      next: (page) => {
        this.setStat(1, String(page.totalElements));
        this.loading.set(false);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
    this.complaintService.search({ size: 6 }).subscribe({
      next: (page) => {
        this.complaints.set(page.content);
        this.setStat(0, String(page.totalElements));
      },
      error: () => undefined,
    });
    this.restaurantService.topBest().subscribe({
      next: (list) => this.topRestaurants.set(list.slice(0, 6)),
      error: () => undefined,
    });
    // Stats globales publiques (Étape 7) — écrase les totaux partiels ci-dessus si dispo.
    this.statsService.getPublicStats().subscribe({
      next: (s) => {
        this.setStat(0, String(s.reclamationsPubliees));
        this.setStat(1, String(s.totalRestaurants));
        this.setStat(3, String(s.totalUtilisateurs));
      },
      error: () => undefined,
    });
  }

  goSearch(): void {
    void this.router.navigate(['/search'], { queryParams: { q: this.query.value?.trim() || undefined } });
  }

  goSearchTerm(term: string): void {
    this.query.setValue(term);
    void this.router.navigate(['/search'], { queryParams: { q: term } });
  }

  private setStat(index: number, value: string): void {
    this.stats.update((list) => list.map((s, i) => (i === index ? { ...s, value } : s)));
  }
}
