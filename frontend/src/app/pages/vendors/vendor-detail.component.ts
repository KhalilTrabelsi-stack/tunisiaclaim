import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { plateformeLabel } from '../../core/constants/tunisia';
import { Complaint, OnlineVendor } from '../../core/models/models';
import { AccountService } from '../../core/services/account.service';
import { AuthService } from '../../core/services/auth.service';
import { ComplaintService } from '../../core/services/complaint.service';
import { SeoService } from '../../core/services/seo.service';
import { VendorService } from '../../core/services/vendor.service';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';
import { StarsComponent } from '../../shared/stars.component';

@Component({
  selector: 'app-vendor-detail',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule,
    ComplaintCardComponent, StarsComponent,
  ],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-16"><mat-spinner></mat-spinner></div>
    } @else if (error() || !vendor()) {
      <section class="mx-auto max-w-6xl px-4 py-10"><p>Vendeur introuvable.</p></section>
    } @else {
      <section class="mx-auto max-w-6xl px-4 py-8">
        <a mat-button routerLink="/vendors">← Tous les vendeurs</a>
        <div class="mt-2 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div>
            <div class="flex items-start gap-3">
              <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-tc-beige text-2xl font-bold text-tc-red">
                {{ vendor()!.nom.charAt(0).toUpperCase() }}
              </div>
              <div>
                <h1 class="m-0 flex items-center gap-2 text-3xl font-extrabold">
                  {{ vendor()!.nom }}
                  @if (vendor()!.verifie) {
                    <mat-icon class="text-tc-red" title="Vendeur vérifié">verified</mat-icon>
                  }
                </h1>
                <p class="mt-1 text-stone-600 dark:text-stone-300">
                  {{ plateformeLabel(vendor()!.plateforme) }}@if (vendor()!.ville) { · {{ vendor()!.ville }} }
                  @if (vendor()!.verifie) { <span class="ms-2 font-semibold text-tc-red">✓ Vérifié</span> }
                </p>
              </div>
            </div>

            <div class="mt-3 flex items-center gap-3">
              <app-stars [value]="vendor()!.noteMoyenne"></app-stars>
              <span class="text-sm text-stone-500">{{ vendor()!.nombreReclamations }} réclamation(s) publiée(s)</span>
            </div>
            @if (vendor()!.description) {
              <p class="mt-4 whitespace-pre-line">{{ vendor()!.description }}</p>
            }
            @if (vendor()!.url) {
              <p class="mt-3">
                <a [href]="vendor()!.url" target="_blank" rel="noopener" class="font-medium text-tc-red hover:underline">
                  {{ vendor()!.url }} ↗
                </a>
              </p>
            }

            <h2 class="mt-8 text-xl font-bold">Réclamations sur ce vendeur</h2>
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
                <p class="font-semibold">Produit non reçu, différent, arnaque ?</p>
                <p class="text-sm text-stone-600 dark:text-stone-300">Dépose une réclamation publique (modérée). Joins-y captures de conversation et preuves de paiement si tu les as.</p>
                <a mat-raised-button color="primary" class="mt-3 w-full"
                   [routerLink]="['/complaints/new']"
                   [queryParams]="{ type: 'PRODUIT', vendorId: vendor()!.id }">Déposer une réclamation produit</a>
                @if (auth.isLoggedIn()) {
                  <button mat-stroked-button class="mt-2 w-full" (click)="toggleFollow()">
                    {{ following() ? 'Ne plus suivre ce vendeur' : 'Suivre ce vendeur' }}
                  </button>
                } @else {
                  <a mat-stroked-button class="mt-2 w-full" routerLink="/auth/login">Connecte-toi pour suivre</a>
                }
              </mat-card-content>
            </mat-card>

            @if (auth.currentUser()?.role === 'VENDEUR' && !vendor()!.verifie) {
              <mat-card class="tc-card">
                <mat-card-content>
                  <p class="font-semibold">C'est ta boutique ?</p>
                  <p class="text-sm text-stone-600 dark:text-stone-300">
                    @if (vendor()!.verificationDemandee) {
                      Demande de badge Vérifié en cours d'examen par l'administration.
                    } @else {
                      Demande le badge Vérifié pour rassurer tes clients (validation admin).
                    }
                  </p>
                  @if (!vendor()!.verificationDemandee) {
                    <button mat-stroked-button color="primary" class="mt-2 w-full" (click)="requestVerification()">
                      Demander le badge Vérifié
                    </button>
                  }
                </mat-card-content>
              </mat-card>
            }
          </aside>
        </div>
      </section>
    }
  `,
})
export class VendorDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly vendorService = inject(VendorService);
  private readonly complaintService = inject(ComplaintService);
  private readonly accountService = inject(AccountService);
  readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly seo = inject(SeoService);

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly vendor = signal<OnlineVendor | null>(null);
  readonly complaints = signal<Complaint[]>([]);
  readonly following = signal(false);

  plateformeLabel(value: OnlineVendor['plateforme']): string {
    return plateformeLabel(value);
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error.set(true); this.loading.set(false); return; }
    forkJoin({
      vendor: this.vendorService.getById(id),
      complaints: this.complaintService.search({ vendorId: id, size: 20 }),
    }).subscribe({
      next: ({ vendor, complaints }) => {
        this.vendor.set(vendor);
        this.complaints.set(complaints.content);
        this.loading.set(false);
        this.seo.setVendor(vendor);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  toggleFollow(): void {
    const v = this.vendor();
    if (!v) return;
    this.accountService.followVendor(v.id).subscribe({
      next: () => {
        this.following.update((x) => !x);
        this.snackBar.open(this.following() ? 'Vendeur suivi' : 'Suivi retiré', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  requestVerification(): void {
    const v = this.vendor();
    if (!v) return;
    this.vendorService.requestVerification(v.id).subscribe({
      next: (updated) => {
        this.vendor.set(updated);
        this.snackBar.open('Demande envoyée à l’administration', 'OK', { duration: 2500 });
      },
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Demande impossible (propriétaire uniquement)', 'OK', { duration: 3000 }),
    });
  }
}
