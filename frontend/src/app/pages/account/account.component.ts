import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GOVERNORATS } from '../../core/constants/tunisia';
import { AppNotification, Complaint, Favorite } from '../../core/models/models';
import { AccountService } from '../../core/services/account.service';
import { AuthService } from '../../core/services/auth.service';
import { ComplaintService } from '../../core/services/complaint.service';
import { StatusChipComponent } from '../../shared/status-chip.component';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [
    DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatChipsModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, StatusChipComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="m-0 text-3xl font-extrabold">Mon compte</h1>
        @if (auth.currentUser()) {
          <mat-chip-set aria-label="Badges">
            <mat-chip>{{ auth.currentUser()!.role }}</mat-chip>
            @if (myComplaints().length >= 5) { <mat-chip>Contributeur actif</mat-chip> }
            @if (myComplaints().length >= 10) { <mat-chip>Top réclamant</mat-chip> }
          </mat-chip-set>
        }
        <a mat-raised-button color="primary" class="ms-auto" routerLink="/complaints/new">+ Nouvelle réclamation</a>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_2fr]">
        <div class="space-y-6">
          <mat-card class="tc-card">
            <mat-card-content>
              <h2 class="font-bold">Profil</h2>
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="mt-3 space-y-3">
                <div class="grid grid-cols-2 gap-3">
                  <mat-form-field appearance="outline"><mat-label>Prénom</mat-label><input matInput formControlName="prenom"></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>Nom</mat-label><input matInput formControlName="nom"></mat-form-field>
                </div>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Ville</mat-label>
                  <mat-select formControlName="ville">
                    <mat-option value="">—</mat-option>
                    @for (g of guvernorats; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>URL avatar</mat-label>
                  <input matInput formControlName="avatarUrl">
                </mat-form-field>
                <button mat-raised-button color="primary" type="submit">Enregistrer</button>
              </form>
            </mat-card-content>
          </mat-card>

          <mat-card class="tc-card">
            <mat-card-content>
              <div class="flex items-center justify-between">
                <h2 class="font-bold">Notifications</h2>
                <button mat-button color="primary" (click)="markAllRead()">Tout marquer lu</button>
              </div>
              @if (notifications().length) {
                <ul class="mt-2 space-y-2 text-sm">
                  @for (n of notifications(); track n.id) {
                    <li class="border-b border-stone-100 pb-2 dark:border-stone-800" [class.opacity-60]="n.lue">
                      {{ n.message }}
                      <span class="block text-xs text-stone-500">{{ n.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
                    </li>
                  }
                </ul>
              } @else { <p class="text-sm text-stone-500">Aucune notification.</p> }
            </mat-card-content>
          </mat-card>
        </div>

        <div class="space-y-6">
          <mat-card class="tc-card">
            <mat-card-content>
              <h2 class="font-bold">Mes réclamations</h2>
              @if (myComplaints().length) {
                <ul class="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
                  @for (c of myComplaints(); track c.id) {
                    <li class="flex flex-wrap items-center gap-2 py-3">
                      <a [routerLink]="['/complaints', c.id]" class="font-medium hover:text-tc-red">
                        {{ c.type === 'RESTAURANT' ? c.restaurantNom : c.vendorNom }}
                      </a>
                      <app-status-chip [statut]="c.statut"></app-status-chip>
                      <span class="text-xs text-stone-500">{{ c.createdAt | date: 'dd/MM/yyyy' }}</span>
                      <span class="ms-auto flex gap-1">
                        @if (c.statut === 'PUBLIEE') {
                          <button mat-button (click)="resolve(c)">Résolue</button>
                        }
                        <button mat-button color="warn" (click)="remove(c)">Supprimer</button>
                      </span>
                    </li>
                  }
                </ul>
              } @else {
                <p class="mt-2 text-sm text-stone-500">Aucune réclamation pour le moment.</p>
              }
            </mat-card-content>
          </mat-card>

          <mat-card class="tc-card">
            <mat-card-content>
              <h2 class="font-bold">Restaurants / vendeurs suivis</h2>
              @if (favorites().length) {
                <ul class="mt-2 space-y-1 text-sm">
                  @for (f of favorites(); track f.id) {
                    <li>
                      @if (f.type === 'RESTAURANT') {
                        <a [routerLink]="['/restaurants', f.targetId]" class="hover:text-tc-red">Restaurant suivi</a>
                      } @else {
                        <a [routerLink]="['/vendors', f.targetId]" class="hover:text-tc-red">Vendeur suivi</a>
                      }
                      <span class="text-xs text-stone-500">· suivi le {{ f.createdAt | date: 'dd/MM/yyyy' }}</span>
                    </li>
                  }
                </ul>
              } @else { <p class="text-sm text-stone-500">Aucun suivi. Utilise « Suivre » sur une fiche.</p> }
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </section>
  `,
})
export class AccountComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly accountService = inject(AccountService);
  private readonly complaintService = inject(ComplaintService);
  private readonly snackBar = inject(MatSnackBar);

  readonly guvernorats = GOVERNORATS;
  readonly myComplaints = signal<Complaint[]>([]);
  readonly notifications = signal<AppNotification[]>([]);
  readonly favorites = signal<Favorite[]>([]);

  readonly profileForm = this.fb.nonNullable.group({
    prenom: [''],
    nom: [''],
    ville: [''],
    avatarUrl: [''],
  });

  ngOnInit(): void {
    const u = this.auth.currentUser();
    if (u) {
      this.profileForm.patchValue({ prenom: u.prenom, nom: u.nom, ville: u.ville ?? '', avatarUrl: u.avatarUrl ?? '' });
    }
    this.loadMyComplaints();
    this.accountService.notifications(0, 20).subscribe({
      next: (p) => this.notifications.set(p.content), error: () => undefined,
    });
    this.accountService.favorites().subscribe({
      next: (f) => this.favorites.set(f), error: () => undefined,
    });
  }

  saveProfile(): void {
    const v = this.profileForm.getRawValue();
    this.accountService.updateProfile({
      prenom: v.prenom || undefined, nom: v.nom || undefined,
      ville: v.ville || undefined, avatarUrl: v.avatarUrl || undefined,
    }).subscribe({
      next: () => {
        this.auth.refreshMe().subscribe();
        this.snackBar.open('Profil enregistré', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Enregistrement impossible', 'OK', { duration: 2000 }),
    });
  }

  markAllRead(): void {
    this.accountService.markAllNotificationsRead().subscribe({
      next: () => this.notifications.update((list) => list.map((n) => ({ ...n, lue: true }))),
      error: () => undefined,
    });
  }

  resolve(c: Complaint): void {
    this.complaintService.resolveMine(c.id).subscribe({
      next: () => this.loadMyComplaints(),
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  remove(c: Complaint): void {
    if (!confirm('Supprimer définitivement cette réclamation ?')) return;
    this.complaintService.deleteMine(c.id).subscribe({
      next: () => this.loadMyComplaints(),
      error: () => this.snackBar.open('Suppression impossible', 'OK', { duration: 2000 }),
    });
  }

  private loadMyComplaints(): void {
    this.accountService.myComplaints(0, 50).subscribe({
      next: (p) => this.myComplaints.set(p.content), error: () => undefined,
    });
  }
}
