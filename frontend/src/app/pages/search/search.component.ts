import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Complaint, OnlineVendor, Restaurant } from '../../core/models/models';
import { ComplaintService } from '../../core/services/complaint.service';
import { RestaurantService } from '../../core/services/restaurant.service';
import { SeoService } from '../../core/services/seo.service';
import { TranslateModule } from '@ngx-translate/core';
import { VendorService } from '../../core/services/vendor.service';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';
import { RestaurantCardComponent } from '../../shared/restaurant-card.component';
import { VendorCardComponent } from '../../shared/vendor-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, ComplaintCardComponent, RestaurantCardComponent, VendorCardComponent, TranslateModule,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">{{ 'searchPage.title' | translate }}</h1>
      <form class="mt-4 flex max-w-xl gap-2" (ngSubmit)="runSearch()">
        <mat-form-field appearance="outline" class="flex-1">
          <mat-label>Nom, ville, cuisine, mot-clé…</mat-label>
          <input matInput [formControl]="query" autocomplete="off">
          <mat-icon matPrefix>search</mat-icon>
        </mat-form-field>
        <button mat-raised-button color="primary" type="submit" class="h-14">Rechercher</button>
      </form>

      @if (loading()) {
        <div class="flex justify-center py-12"><mat-spinner></mat-spinner></div>
      } @else if (searched()) {
        <h2 class="mt-8 text-xl font-bold">Restaurants ({{ restaurants().length }})</h2>
        @if (restaurants().length) {
          <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (r of restaurants(); track r.id) { <app-restaurant-card [restaurant]="r"></app-restaurant-card> }
          </div>
        } @else { <p class="text-stone-600 dark:text-stone-300">Aucun restaurant trouvé.</p> }

        <h2 class="mt-10 text-xl font-bold">Vendeurs en ligne ({{ vendors().length }})</h2>
        @if (vendors().length) {
          <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (v of vendors(); track v.id) { <app-vendor-card [vendor]="v"></app-vendor-card> }
          </div>
        } @else { <p class="text-stone-600 dark:text-stone-300">Aucun vendeur trouvé (nom ou URL).</p> }

        <h2 class="mt-10 text-xl font-bold">Réclamations ({{ complaints().length }})</h2>
        @if (complaints().length) {
          <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (c of complaints(); track c.id) { <app-complaint-card [complaint]="c"></app-complaint-card> }
          </div>
        } @else { <p class="text-stone-600 dark:text-stone-300">Aucune réclamation ne contient ce terme.</p> }
      }
    </section>
  `,
})
export class SearchComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantService = inject(RestaurantService);
  private readonly complaintService = inject(ComplaintService);
  private readonly vendorService = inject(VendorService);
  private readonly seo = inject(SeoService);

  readonly query = new FormControl('');
  readonly loading = signal(false);
  readonly searched = signal(false);
  readonly restaurants = signal<Restaurant[]>([]);
  readonly vendors = signal<OnlineVendor[]>([]);
  readonly complaints = signal<Complaint[]>([]);

  ngOnInit(): void {
    this.seo.setGeneric('Recherche', 'Recherche universelle Win Kol Chay : restaurants, vendeurs en ligne et réclamations publiques en Tunisie.');
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) {
      this.query.setValue(q);
      this.runSearch(q);
    }
  }

  runSearch(explicit?: string): void {
    const q = (explicit ?? this.query.value ?? '').trim();
    if (!q) return;
    this.loading.set(true);
    this.searched.set(true);
    let pending = 3;
    const done = () => { if (--pending === 0) this.loading.set(false); };
    this.restaurantService.search({ q, size: 12 }).subscribe({
      next: (p) => { this.restaurants.set(p.content); done(); }, error: done,
    });
    this.vendorService.search({ q, size: 12 }).subscribe({
      next: (p) => { this.vendors.set(p.content); done(); }, error: done,
    });
    this.complaintService.search({ q, size: 12 }).subscribe({
      next: (p) => { this.complaints.set(p.content); done(); }, error: done,
    });
  }
}
