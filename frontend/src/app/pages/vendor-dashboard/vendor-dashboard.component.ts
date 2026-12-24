import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { Complaint, VendorOverview } from '../../core/models/models';
import { VendorDashboardService } from '../../core/services/vendor-dashboard.service';
import { ComplaintCardComponent } from '../../shared/complaint-card.component';
import { StarsComponent } from '../../shared/stars.component';

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule,
    BaseChartDirective, ComplaintCardComponent, StarsComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <h1 class="m-0 text-3xl font-extrabold">Mon espace professionnel</h1>
      <p class="mt-1 text-stone-600 dark:text-stone-300">Réclamations reçues sur tes restaurants et vendeurs, réponses officielles depuis chaque page détail.</p>

      @if (loading()) {
        <div class="flex justify-center py-12"><mat-spinner></mat-spinner></div>
      } @else if (error()) {
        <mat-card class="tc-card mt-6"><mat-card-content>Aperçu indisponible (backend injoignable ?).</mat-card-content></mat-card>
      } @else if (overview()) {
        <div class="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          @for (s of statCards(); track s.label) {
            <mat-card class="tc-card text-center">
              <mat-card-content>
                <p class="m-0 text-3xl font-extrabold text-tc-red">{{ s.value }}</p>
                <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">{{ s.label }}</p>
              </mat-card-content>
            </mat-card>
          }
        </div>

        <div class="mt-6 grid gap-6 lg:grid-cols-2">
          <div class="space-y-6">
            <mat-card class="tc-card">
              <mat-card-content>
                <h2 class="font-bold">Mes restaurants</h2>
                @if (overview()!.restaurants.length) {
                  <ul class="mt-2 space-y-2">
                    @for (r of overview()!.restaurants; track r.id) {
                      <li class="flex items-center gap-2">
                        <a [routerLink]="['/restaurants', r.id]" class="font-medium hover:text-tc-red">{{ r.nom }}</a>
                        <app-stars [value]="r.noteMoyenne" class="ms-auto"></app-stars>
                        <span class="text-xs text-stone-500">{{ r.nombreReclamations }} réclam.</span>
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="text-sm text-stone-500">Aucune fiche restaurant.</p>
                  <a mat-stroked-button routerLink="/restaurants/new" class="mt-2">+ Créer un restaurant</a>
                }
              </mat-card-content>
            </mat-card>

            <mat-card class="tc-card">
              <mat-card-content>
                <h2 class="font-bold">Mes boutiques / vendeurs</h2>
                @if (overview()!.vendeurs.length) {
                  <ul class="mt-2 space-y-2">
                    @for (v of overview()!.vendeurs; track v.id) {
                      <li class="flex items-center gap-2">
                        <a [routerLink]="['/vendors', v.id]" class="font-medium hover:text-tc-red">{{ v.nom }}</a>
                        <app-stars [value]="v.noteMoyenne" class="ms-auto"></app-stars>
                        <span class="text-xs text-stone-500">{{ v.nombreReclamations }} réclam.</span>
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="text-sm text-stone-500">Aucune fiche vendeur.</p>
                  <a mat-stroked-button routerLink="/vendors/new" class="mt-2">+ Créer un vendeur</a>
                }
              </mat-card-content>
            </mat-card>
          </div>

          <mat-card class="tc-card h-fit">
            <mat-card-content>
              <h2 class="font-bold">Réclamations reçues (30 jours)</h2>
              <div class="relative h-64">
                <canvas baseChart [data]="timelineData()" [options]="lineOptions" type="line"></canvas>
              </div>
              <p class="mt-2 text-xs text-stone-500">Pour répondre officiellement, ouvre une réclamation ci-dessous puis utilise le formulaire « Répondre officiellement ».</p>
            </mat-card-content>
          </mat-card>
        </div>

        <h2 class="mt-10 text-xl font-bold">Réclamations reçues</h2>
        @if (received().length) {
          <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (c of received(); track c.id) { <app-complaint-card [complaint]="c"></app-complaint-card> }
          </div>
        } @else {
          <p class="text-stone-600 dark:text-stone-300">Aucune réclamation reçue pour le moment.</p>
        }
      }
    </section>
  `,
})
export class VendorDashboardComponent implements OnInit {
  private readonly dashboardService = inject(VendorDashboardService);

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly overview = signal<VendorOverview | null>(null);
  readonly received = signal<Complaint[]>([]);

  readonly lineOptions: ChartConfiguration<'line'>['options'] = { responsive: true, maintainAspectRatio: false };

  ngOnInit(): void {
    this.dashboardService.overview().subscribe({
      next: (o) => { this.overview.set(o); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
    this.dashboardService.receivedComplaints(0, 30).subscribe({
      next: (p) => this.received.set(p.content),
      error: () => undefined,
    });
  }

  statCards(): { label: string; value: number }[] {
    const o = this.overview();
    if (!o) return [];
    return [
      { label: 'Réclamations reçues', value: o.totalRecues },
      { label: 'En attente', value: o.enAttente },
      { label: 'Publiées', value: o.publiees },
      { label: 'Résolues', value: o.resolues },
    ];
  }

  timelineData(): ChartData<'line'> {
    const points = this.overview()?.timeline30j ?? [];
    return {
      labels: points.map((p) => p.jour),
      datasets: [{
        label: 'Réclamations reçues / jour',
        data: points.map((p) => p.nombre),
        borderColor: '#E70013',
        backgroundColor: 'rgba(231,0,19,0.12)',
        fill: true,
        tension: 0.3,
      }],
    };
  }
}
