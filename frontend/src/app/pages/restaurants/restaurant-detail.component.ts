import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { Complaint, Restaurant } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { AccountService } from '../../core/services/account.service';
import { ComplaintService } from '../../core/services/complaint.service';
import { RestaurantService } from '../../core/services/restaurant.service';
import { SeoService } from '../../core/services/seo.service';
import { environment } from '../../../environments/environment';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';
import { StarsComponent } from '../../shared/stars.component';

@Component({
  selector: 'app-restaurant-detail',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule,
    ComplaintCardComponent, StarsComponent,
  ],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-16"><mat-spinner></mat-spinner></div>
    } @else if (error() || !restaurant()) {
      <section class="mx-auto max-w-6xl px-4 py-10"><p>Restaurant introuvable.</p></section>
    } @else {
      <section class="mx-auto max-w-6xl px-4 py-8">
        <a mat-button routerLink="/restaurants">← Tous les restaurants</a>
        <div class="mt-2 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div>
            @if (restaurant()!.photoUrl) {
              <img [src]="restaurant()!.photoUrl" [alt]="restaurant()!.nom" class="mb-4 h-64 w-full rounded-2xl object-cover">
            }
            <h1 class="m-0 text-3xl font-extrabold">{{ restaurant()!.nom }}</h1>
            <p class="mt-1 flex items-center gap-1 text-stone-600 dark:text-stone-300">
              <mat-icon class="text-base">place</mat-icon>
              {{ restaurant()!.adresse || restaurant()!.ville }}
              @if (restaurant()!.cuisineType) { <span>· {{ restaurant()!.cuisineType }}</span> }
            </p>
            <div class="mt-2 flex items-center gap-3">
              <app-stars [value]="restaurant()!.noteMoyenne"></app-stars>
              <span class="text-sm text-stone-500">{{ restaurant()!.nombreReclamations }} réclamation(s) publiée(s)</span>
            </div>
            @if (restaurant()!.description) {
              <p class="mt-4 whitespace-pre-line">{{ restaurant()!.description }}</p>
            }

            <h2 class="mt-8 text-xl font-bold">Réclamations sur ce restaurant</h2>
            @if (complaints().length) {
              <div class="mt-3 grid gap-4 sm:grid-cols-2">
                @for (c of complaints(); track c.id) { <app-complaint-card [complaint]="c"></app-complaint-card> }
              </div>
            } @else {
              <p class="text-stone-600 dark:text-stone-300">Aucune réclamation publiée pour le moment.</p>
            }
          </div>

          <aside class="space-y-4">
            <mat-card class="tc-card">
              <mat-card-content>
                <p class="font-semibold">Tu as vécu une mauvaise expérience ici ?</p>
                <p class="text-sm text-stone-600 dark:text-stone-300">Dépose une réclamation publique (modérée avant publication). Ajoute jusqu'à 5 photos preuves.</p>
                <a mat-raised-button color="primary" class="mt-3 w-full" [routerLink]="['/complaints/new']" [queryParams]="{ restaurantId: restaurant()!.id }">Déposer une réclamation</a>
                @if (auth.isLoggedIn()) {
                  <button mat-stroked-button class="mt-2 w-full" (click)="toggleFollow()">
                    {{ following() ? 'Ne plus suivre' : 'Suivre ce restaurant' }}
                  </button>
                } @else {
                  <a mat-stroked-button class="mt-2 w-full" routerLink="/auth/login">Connecte-toi pour suivre</a>
                }
              </mat-card-content>
            </mat-card>

            <mat-card class="tc-card">
              <mat-card-content>
                <p class="font-semibold">Infos pratiques</p>
                <ul class="mt-2 space-y-1 text-sm">
                  @if (restaurant()!.telephone) { <li>Tél : {{ restaurant()!.telephone }}</li> }
                  <li>Ville : {{ restaurant()!.ville }}</li>
                  @for (h of horaires(); track h) { <li>{{ h }}</li> }
                </ul>
                @if (mapsUrl()) {
                  <a mat-button color="primary" [href]="mapsUrl()" target="_blank" rel="noopener">Ouvrir dans Google Maps ↗</a>
                  @if (!hasMapsKey) {
                    <p class="text-xs text-stone-500">Carte intégrée désactivée (clé API non configurée) — lien externe à la place.</p>
                  }
                }
              </mat-card-content>
            </mat-card>
          </aside>
        </div>
      </section>
    }
  `,
})
export class RestaurantDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantService = inject(RestaurantService);
  private readonly complaintService = inject(ComplaintService);
  private readonly accountService = inject(AccountService);
  readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly seo = inject(SeoService);

  readonly hasMapsKey = !!environment.googleMapsApiKey;

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly restaurant = signal<Restaurant | null>(null);
  readonly complaints = signal<Complaint[]>([]);
  readonly following = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error.set(true); this.loading.set(false); return; }
    forkJoin({
      restaurant: this.restaurantService.getById(id),
      complaints: this.complaintService.search({ restaurantId: id, size: 20 }),
    }).subscribe({
      next: ({ restaurant, complaints }) => {
        this.restaurant.set(restaurant);
        this.complaints.set(complaints.content);
        this.loading.set(false);
        this.seo.setRestaurant(restaurant);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  horaires(): string[] {
    const h = this.restaurant()?.horairesJson;
    return h ? Object.entries(h).map(([jour, value]) => `${jour} : ${value}`) : [];
  }

  mapsUrl(): string | null {
    const r = this.restaurant();
    if (!r) return null;
    if (r.latitude != null && r.longitude != null) {
      return `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`;
    }
    const q = encodeURIComponent(`${r.nom} ${r.adresse ?? ''} ${r.ville}`);
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  toggleFollow(): void {
    const r = this.restaurant();
    if (!r) return;
    this.accountService.followRestaurant(r.id).subscribe({
      next: () => {
        this.following.update((v) => !v);
        this.snackBar.open(this.following() ? 'Restaurant suivi' : 'Suivi retiré', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }
}
