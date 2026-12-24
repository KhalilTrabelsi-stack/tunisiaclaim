import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { OnlineVendor } from '../core/models/models';
import { plateformeLabel } from '../core/constants/tunisia';
import { StarsComponent } from './stars.component';

@Component({
  selector: 'app-vendor-card',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule, StarsComponent],
  template: `
    <mat-card class="tc-card h-full cursor-pointer hover:shadow-card" [routerLink]="['/vendors', vendor.id]">
      <mat-card-content class="pt-3">
        <div class="flex items-start gap-2">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tc-beige text-lg font-bold text-tc-red">
            {{ vendor.nom.charAt(0).toUpperCase() }}
          </div>
          <div class="min-w-0">
            <h3 class="m-0 flex items-center gap-1 font-serif text-lg font-bold leading-snug">
              <span class="truncate">{{ vendor.nom }}</span>
              @if (vendor.verifie) {
                <mat-icon class="shrink-0 text-base text-tc-red" title="Vendeur vérifié">verified</mat-icon>
              }
            </h3>
            <p class="mt-0.5 text-xs text-stone-500">
              {{ plateformeLabel(vendor.plateforme) }}@if (vendor.ville) { · {{ vendor.ville }} }
            </p>
          </div>
        </div>
        @if (vendor.description) {
          <p class="mt-2 line-clamp-2 text-sm text-stone-600 dark:text-stone-300">{{ vendor.description }}</p>
        }
        <div class="mt-3 flex items-center justify-between">
          <app-stars [value]="vendor.noteMoyenne"></app-stars>
          <span class="text-xs text-stone-500">{{ vendor.nombreReclamations }} réclamation(s)</span>
        </div>
        @if (vendor.verifie) {
          <p class="mt-2 text-xs font-semibold text-tc-red">✓ Badge Vérifié</p>
        }
      </mat-card-content>
    </mat-card>
  `,
})
export class VendorCardComponent {
  @Input({ required: true }) vendor!: OnlineVendor;

  plateformeLabel(value: OnlineVendor['plateforme']): string {
    return plateformeLabel(value);
  }
}
