import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import {
  AbuseReport, AdminOverview, ComplaintCategory, User,
} from '../../core/models/models';
import { AdminService } from '../../core/services/admin.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    DatePipe, RouterLink, MatButtonModule, MatCardModule, MatIconModule,
    MatProgressSpinnerModule, MatTabsModule, BaseChartDirective,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="m-0 text-3xl font-extrabold">Administration</h1>
          <p class="mt-1 text-stone-600 dark:text-stone-300">Vue globale, modération, signalements, utilisateurs, catégories et exports.</p>
        </div>
        <a mat-raised-button color="primary" routerLink="/admin/moderation">File de modération</a>
      </div>

      @if (loading()) {
        <div class="flex justify-center py-12"><mat-spinner></mat-spinner></div>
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

        <mat-tab-group class="mt-6" animationDuration="0ms">
          <mat-tab label="Aperçu & tendances">
            <div class="grid gap-6 py-4 lg:grid-cols-2">
              <mat-card class="tc-card">
                <mat-card-content>
                  <h2 class="font-bold">Réclamations par jour (30 derniers jours)</h2>
                  <div class="relative h-64"><canvas baseChart [data]="timelineData()" [options]="lineOptions" type="line"></canvas></div>
                </mat-card-content>
              </mat-card>
              <mat-card class="tc-card">
                <mat-card-content>
                  <h2 class="font-bold">Réclamations par statut</h2>
                  <div class="relative h-64"><canvas baseChart [data]="statusData()" [options]="doughnutOptions" type="doughnut"></canvas></div>
                </mat-card-content>
              </mat-card>
              <mat-card class="tc-card lg:col-span-2">
                <mat-card-content>
                  <h2 class="font-bold">Réclamations par catégorie</h2>
                  <div class="relative h-72"><canvas baseChart [data]="categoryData()" [options]="barOptions" type="bar"></canvas></div>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="Signalements">
            <div class="py-4">
              @if (abuses().length) {
                <div class="space-y-3">
                  @for (a of abuses(); track a.id) {
                    <mat-card class="tc-card">
                      <mat-card-content>
                        <p class="text-sm">
                          <a [routerLink]="['/complaints', a.complaintId]" class="font-semibold hover:text-tc-red">Réclamation signalée</a>
                          <span class="text-stone-500"> · {{ a.createdAt | date: 'dd/MM/yyyy HH:mm' }} · par {{ a.auteurEmail }}</span>
                        </p>
                        <p class="mt-1 whitespace-pre-line">{{ a.raison }}</p>
                        <button mat-stroked-button color="primary" class="mt-2" (click)="handleAbuse(a)">Marquer traité</button>
                      </mat-card-content>
                    </mat-card>
                  }
                </div>
              } @else { <p class="text-stone-600 dark:text-stone-300">Aucun signalement en attente. 🎉</p> }
            </div>
          </mat-tab>

          <mat-tab label="Utilisateurs">
            <div class="py-4">
              @if (users().length) {
                <div class="space-y-2">
                  @for (u of users(); track u.id) {
                    <div class="tc-card flex flex-wrap items-center gap-2 rounded-xl p-3">
                      <span class="font-semibold">{{ u.prenom }} {{ u.nom }}</span>
                      <span class="text-sm text-stone-500">{{ u.email }}</span>
                      <span class="rounded-full bg-tc-beige px-2 py-0.5 text-xs font-semibold">{{ u.role }}</span>
                      @if (u.ville) { <span class="text-xs text-stone-500">{{ u.ville }}</span> }
                      @if (u.banni) { <span class="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-900">Banni</span> }
                      <button mat-stroked-button class="ms-auto" [color]="u.banni ? 'primary' : 'warn'"
                        [disabled]="u.id === auth.currentUser()?.id" (click)="toggleBan(u)">
                        {{ u.banni ? 'Débannir' : 'Bannir' }}
                      </button>
                    </div>
                  }
                </div>
              } @else { <p class="text-stone-600 dark:text-stone-300">Aucun utilisateur.</p> }
              <p class="mt-2 text-xs text-stone-500">50 premiers utilisateurs (pagination complète : évolution v2).</p>
            </div>
          </mat-tab>

          <mat-tab label="Catégories">
            <div class="space-y-2 py-4">
              @for (cat of categories(); track cat.id) {
                <div class="tc-card flex flex-wrap items-center gap-2 rounded-xl p-3">
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold text-white" [style.background]="cat.couleur || '#6B7280'">{{ cat.type }}</span>
                  <span class="font-mono text-sm">{{ cat.nom }}</span>
                  <input #libelle type="text" [value]="cat.libelle || ''" placeholder="Libellé"
                    class="w-44 rounded border border-stone-300 px-2 py-1 text-sm dark:border-stone-600 dark:bg-stone-800">
                  <input #icone type="text" [value]="cat.icone || ''" placeholder="Icône"
                    class="w-32 rounded border border-stone-300 px-2 py-1 text-sm dark:border-stone-600 dark:bg-stone-800">
                  <input #couleur type="text" [value]="cat.couleur || ''" placeholder="#E70013"
                    class="w-24 rounded border border-stone-300 px-2 py-1 text-sm dark:border-stone-600 dark:bg-stone-800">
                  <button mat-stroked-button color="primary" class="ms-auto"
                    (click)="saveCategory(cat, libelle.value, icone.value, couleur.value)">Enregistrer</button>
                </div>
              }
              @if (!categories().length) { <p class="text-stone-600 dark:text-stone-300">Aucune catégorie (seed V5 non appliqué ?).</p> }
            </div>
          </mat-tab>

          <mat-tab label="Exports">
            <div class="py-4">
              <mat-card class="tc-card">
                <mat-card-content>
                  <p class="font-semibold">Export CSV des réclamations</p>
                  <p class="text-sm text-stone-600 dark:text-stone-300">Toutes les réclamations (id, type, cible, catégorie, note, statut, auteur, date).</p>
                  <button mat-raised-button color="primary" class="mt-3" (click)="downloadCsv()">
                    <mat-icon>download</mat-icon> Télécharger le CSV
                  </button>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>
        </mat-tab-group>
      } @else {
        <p class="mt-6">Aperçu indisponible (backend injoignable ?).</p>
      }
    </section>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly overview = signal<AdminOverview | null>(null);
  readonly abuses = signal<AbuseReport[]>([]);
  readonly users = signal<User[]>([]);
  readonly categories = signal<ComplaintCategory[]>([]);

  readonly lineOptions: ChartConfiguration<'line'>['options'] = { responsive: true, maintainAspectRatio: false };
  readonly barOptions: ChartConfiguration<'bar'>['options'] = { responsive: true, maintainAspectRatio: false };
  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = { responsive: true, maintainAspectRatio: false };

  ngOnInit(): void {
    this.loadOverview();
    this.loadAbuses();
    this.loadUsers();
    this.loadCategories();
  }

  statCards(): { label: string; value: number }[] {
    const o = this.overview();
    if (!o) return [];
    return [
      { label: 'Réclamations en attente', value: o.reclamationsEnAttente },
      { label: 'Réclamations publiées', value: o.reclamationsPubliees },
      { label: 'Utilisateurs', value: o.totalUtilisateurs },
      { label: 'Signalements en attente', value: o.signalementsEnAttente },
      { label: 'Restaurants', value: o.totalRestaurants },
      { label: 'Vendeurs', value: o.totalVendeurs },
      { label: 'Résolues', value: o.reclamationsResolues },
      { label: 'Badges Vérifié en attente', value: o.verificationsEnAttente },
    ];
  }

  timelineData(): ChartData<'line'> {
    const points = this.overview()?.timeline30j ?? [];
    return {
      labels: points.map((p) => p.jour),
      datasets: [{
        label: 'Réclamations / jour',
        data: points.map((p) => p.nombre),
        borderColor: '#E70013',
        backgroundColor: 'rgba(231,0,19,0.12)',
        fill: true,
        tension: 0.3,
      }],
    };
  }

  statusData(): ChartData<'doughnut'> {
    const o = this.overview();
    return {
      labels: ['En attente', 'Publiées', 'Résolues', 'Rejetées'],
      datasets: [{
        data: [o?.reclamationsEnAttente ?? 0, o?.reclamationsPubliees ?? 0, o?.reclamationsResolues ?? 0, o?.reclamationsRejetees ?? 0],
        backgroundColor: ['#F59E0B', '#10B981', '#0EA5E9', '#E70013'],
      }],
    };
  }

  categoryData(): ChartData<'bar'> {
    const items = this.overview()?.parCategorie ?? [];
    return {
      labels: items.map((i) => i.label),
      datasets: [{
        label: 'Réclamations',
        data: items.map((i) => i.valeur),
        backgroundColor: '#E70013',
      }],
    };
  }

  handleAbuse(report: AbuseReport): void {
    this.adminService.handleAbuse(report.id, true).subscribe({
      next: () => { this.loadAbuses(); this.loadOverview(false); },
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  toggleBan(user: User): void {
    this.adminService.setBanned(user.id, !user.banni).subscribe({
      next: () => {
        this.loadUsers();
        this.snackBar.open(user.banni ? 'Utilisateur débanni' : 'Utilisateur banni (sessions révoquées)', 'OK', { duration: 2500 });
      },
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  saveCategory(cat: ComplaintCategory, libelle: string, icone: string, couleur: string): void {
    this.adminService.updateCategory(cat.id, { libelle, icone, couleur }).subscribe({
      next: () => { this.loadCategories(); this.snackBar.open('Catégorie enregistrée', 'OK', { duration: 2000 }); },
      error: () => this.snackBar.open('Enregistrement impossible', 'OK', { duration: 2000 }),
    });
  }

  downloadCsv(): void {
    this.adminService.exportComplaintsCsv().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tunisiaclaim-reclamations.csv';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.snackBar.open('Export impossible', 'OK', { duration: 2000 }),
    });
  }

  private loadOverview(withLoading = true): void {
    if (withLoading) this.loading.set(true);
    this.adminService.overview().subscribe({
      next: (o) => { this.overview.set(o); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  private loadAbuses(): void {
    this.adminService.abuseReports().subscribe({ next: (p) => this.abuses.set(p.content), error: () => undefined });
  }

  private loadUsers(): void {
    this.adminService.users().subscribe({ next: (p) => this.users.set(p.content), error: () => undefined });
  }

  private loadCategories(): void {
    this.adminService.categories().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
  }
}
