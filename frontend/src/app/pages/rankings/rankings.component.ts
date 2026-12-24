import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { OnlineVendor, Restaurant } from '../../core/models/models';
import { RestaurantService } from '../../core/services/restaurant.service';
import { SeoService } from '../../core/services/seo.service';
import { TranslateModule } from '@ngx-translate/core';
import { VendorService } from '../../core/services/vendor.service';
import { StarsComponent } from '../../shared/stars.component';

@Component({
  selector: 'app-rankings',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule, MatProgressSpinnerModule, StarsComponent, TranslateModule],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">{{ 'rankings.title' | translate }}</h1>
      <p class="text-stone-600 dark:text-stone-300">Basés sur les réclamations publiées et les notes moyennes — restaurants et vendeurs en ligne.</p>

      @if (loading()) {
        <div class="flex justify-center py-12"><mat-spinner></mat-spinner></div>
      } @else {
        <div class="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h2 class="flex items-center gap-2 text-xl font-bold"><mat-icon class="text-tc-red">emoji_events</mat-icon> Top restaurants</h2>
            <ol class="mt-3 space-y-2">
              @for (r of best(); track r.id; let i = $index) {
                <li>
                  <a [routerLink]="['/restaurants', r.id]" class="tc-card flex items-center gap-3 rounded-xl p-3 no-underline hover:shadow-card">
                    <span class="text-lg font-extrabold text-tc-red">{{ i + 1 }}</span>
                    <span class="font-semibold">{{ r.nom }}</span>
                    <span class="text-sm text-stone-500">{{ r.ville }}</span>
                    <app-stars [value]="r.noteMoyenne" class="ms-auto"></app-stars>
                  </a>
                </li>
              }
              @if (!best().length) { <li class="text-stone-500">Aucune note pour le moment.</li> }
            </ol>
          </div>
          <div>
            <h2 class="flex items-center gap-2 text-xl font-bold"><mat-icon class="text-tc-red">thumb_down</mat-icon> Restaurants les plus réclamés</h2>
            <ol class="mt-3 space-y-2">
              @for (r of worst(); track r.id; let i = $index) {
                <li>
                  <a [routerLink]="['/restaurants', r.id]" class="tc-card flex items-center gap-3 rounded-xl p-3 no-underline hover:shadow-card">
                    <span class="text-lg font-extrabold text-stone-500">{{ i + 1 }}</span>
                    <span class="font-semibold">{{ r.nom }}</span>
                    <span class="text-sm text-stone-500">{{ r.ville }}</span>
                    <span class="ms-auto text-sm font-medium text-tc-red">{{ r.nombreReclamations }} réclamations</span>
                  </a>
                </li>
              }
              @if (!worst().length) { <li class="text-stone-500">Aucune réclamation publiée pour le moment.</li> }
            </ol>
          </div>
        </div>

        <div class="mt-10 grid gap-6 lg:grid-cols-2">
          <div>
            <h2 class="flex items-center gap-2 text-xl font-bold"><mat-icon class="text-tc-red">verified</mat-icon> Vendeurs les plus fiables</h2>
            <ol class="mt-3 space-y-2">
              @for (v of bestVendors(); track v.id; let i = $index) {
                <li>
                  <a [routerLink]="['/vendors', v.id]" class="tc-card flex items-center gap-3 rounded-xl p-3 no-underline hover:shadow-card">
                    <span class="text-lg font-extrabold text-tc-red">{{ i + 1 }}</span>
                    <span class="font-semibold">{{ v.nom }} @if (v.verifie) { <span class="text-tc-red">✓</span> }</span>
                    <span class="text-sm text-stone-500">{{ v.plateforme }}</span>
                    <app-stars [value]="v.noteMoyenne" class="ms-auto"></app-stars>
                  </a>
                </li>
              }
              @if (!bestVendors().length) { <li class="text-stone-500">Aucun vendeur noté pour le moment.</li> }
            </ol>
          </div>
          <div>
            <h2 class="flex items-center gap-2 text-xl font-bold"><mat-icon class="text-tc-red">warning</mat-icon> Vendeurs les plus réclamés</h2>
            <ol class="mt-3 space-y-2">
              @for (v of worstVendors(); track v.id; let i = $index) {
                <li>
                  <a [routerLink]="['/vendors', v.id]" class="tc-card flex items-center gap-3 rounded-xl p-3 no-underline hover:shadow-card">
                    <span class="text-lg font-extrabold text-stone-500">{{ i + 1 }}</span>
                    <span class="font-semibold">{{ v.nom }}</span>
                    <span class="text-sm text-stone-500">{{ v.plateforme }}</span>
                    <span class="ms-auto text-sm font-medium text-tc-red">{{ v.nombreReclamations }} réclamations</span>
                  </a>
                </li>
              }
              @if (!worstVendors().length) { <li class="text-stone-500">Aucune réclamation publiée pour le moment.</li> }
            </ol>
          </div>
        </div>
      }
    </section>
  `,
})
export class RankingsComponent implements OnInit {
  private readonly restaurantService = inject(RestaurantService);
  private readonly vendorService = inject(VendorService);
  private readonly seo = inject(SeoService);

  readonly loading = signal(true);
  readonly best = signal<Restaurant[]>([]);
  readonly worst = signal<Restaurant[]>([]);
  readonly bestVendors = signal<OnlineVendor[]>([]);
  readonly worstVendors = signal<OnlineVendor[]>([]);

  ngOnInit(): void {
    this.seo.setGeneric('Classements', 'Top et flop des restaurants et vendeurs en ligne tunisiens, calculés depuis les réclamations publiques.');
    let pending = 4;
    const done = () => { if (--pending === 0) this.loading.set(false); };
    this.restaurantService.topBest().subscribe({ next: (v) => { this.best.set(v); done(); }, error: done });
    this.restaurantService.topWorst().subscribe({ next: (v) => { this.worst.set(v); done(); }, error: done });
    this.vendorService.topReliable().subscribe({ next: (v) => { this.bestVendors.set(v); done(); }, error: done });
    this.vendorService.topWorst().subscribe({ next: (v) => { this.worstVendors.set(v); done(); }, error: done });
  }
}
