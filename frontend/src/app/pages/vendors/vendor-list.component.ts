import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { GOVERNORATS, VENDOR_PLATEFORMES } from '../../core/constants/tunisia';
import { OnlineVendor } from '../../core/models/models';
import { SeoService } from '../../core/services/seo.service';
import { TranslateModule } from '@ngx-translate/core';
import { VendorService } from '../../core/services/vendor.service';
import { MatIconModule } from '@angular/material/icon';
import { SkeletonCardsComponent } from '../../shared/skeleton-cards.component';
import { VendorCardComponent } from '../../shared/vendor-card.component';

@Component({
  selector: 'app-vendor-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule,
    MatInputModule, MatPaginatorModule, MatProgressSpinnerModule, MatSelectModule, MatIconModule, VendorCardComponent, SkeletonCardsComponent, TranslateModule,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="m-0 text-3xl font-extrabold">{{ 'vendors.title' | translate }}</h1>
          <p class="mt-1 text-stone-600 dark:text-stone-300">{{ 'vendors.subtitle' | translate }}</p>
        </div>
        <a mat-stroked-button routerLink="/vendors/new">+ {{ 'vendors.addMine' | translate }}</a>
      </div>

      <form [formGroup]="filters" class="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-800 sm:grid-cols-2 lg:grid-cols-4">
        <mat-form-field appearance="outline">
          <mat-label>Rechercher (nom, URL…)</mat-label>
          <input matInput formControlName="q" placeholder="Ex. boutique, facebook…">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Plateforme</mat-label>
          <mat-select formControlName="plateforme">
            <mat-option value="">Toutes</mat-option>
            @for (p of plateformes; track p.value) { <mat-option [value]="p.value">{{ p.label }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ville</mat-label>
          <mat-select formControlName="ville">
            <mat-option value="">Toutes</mat-option>
            @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Note minimum</mat-label>
          <mat-select formControlName="minNote">
            <mat-option value="">Toutes</mat-option>
            <mat-option value="4">4 / 5 et +</mat-option>
            <mat-option value="3">3 / 5 et +</mat-option>
            <mat-option value="2">2 / 5 et +</mat-option>
          </mat-select>
        </mat-form-field>
      </form>

      @if (loading()) {
        <app-skeleton-cards class="mt-6 block"></app-skeleton-cards>
      } @else if (error()) {
        <mat-card class="tc-card mt-6"><mat-card-content>{{ 'common.backendDown' | translate }}</mat-card-content></mat-card>
      } @else if (!vendors().length) {
        <div class="mt-10 flex flex-col items-center gap-2 text-center">
          <mat-icon class="text-5xl text-stone-300">search_off</mat-icon>
          <p class="text-stone-600 dark:text-stone-300">Aucun vendeur ne correspond à ces filtres.</p>
          <button mat-stroked-button color="primary" (click)="resetFilters()">Réinitialiser les filtres</button>
        </div>
      } @else {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (v of vendors(); track v.id) { <app-vendor-card [vendor]="v"></app-vendor-card> }
        </div>
        <mat-paginator class="mt-6 rounded-xl" [length]="total()" [pageSize]="pageSize()" [pageIndex]="page()"
          [pageSizeOptions]="[12, 24, 48]" (page)="onPage($event)" aria-label="Pagination vendeurs"></mat-paginator>
      }
    </section>
  `,
})
export class VendorListComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly vendorService = inject(VendorService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);
  private sub?: Subscription;

  readonly plateformes = VENDOR_PLATEFORMES;
  readonly guvernorats = GOVERNORATS;

  readonly filters = this.fb.nonNullable.group({
    q: [''],
    plateforme: [''],
    ville: [''],
    minNote: [''],
  });

  readonly vendors = signal<OnlineVendor[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly pageSize = signal(12);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.seo.setGeneric('Vendeurs en ligne en Tunisie', 'Réclamations publiques sur les vendeurs en ligne tunisiens : sites web, Facebook, Instagram, TikTok, WhatsApp.');
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.filters.patchValue({ q }, { emitEvent: false });
    this.load();
    this.sub = this.filters.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page.set(0); this.load(); });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  resetFilters(): void {
    this.filters.reset({ q: '', plateforme: '', ville: '', minNote: '' });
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
    this.vendorService.search({
      q: f.q || undefined,
      plateforme: f.plateforme || undefined,
      ville: f.ville || undefined,
      minNote: f.minNote === '' ? undefined : Number(f.minNote),
      page: this.page(),
      size: this.pageSize(),
    }).subscribe({
      next: (p) => { this.vendors.set(p.content); this.total.set(p.totalElements); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }
}
