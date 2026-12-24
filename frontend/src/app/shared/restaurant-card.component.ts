import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Restaurant } from '../core/models/models';
import { StarsComponent } from './stars.component';

@Component({
  selector: 'app-restaurant-card',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule, StarsComponent],
  template: `
    <mat-card class="tc-card group h-full cursor-pointer overflow-hidden hover:shadow-card" [routerLink]="['/restaurants', restaurant.id]">
      @if (restaurant.photoUrl) {
        <img mat-card-image [src]="restaurant.photoUrl" [alt]="restaurant.nom" class="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
      } @else {
        <div class="flex h-36 items-center justify-center bg-tc-beige text-4xl" aria-hidden="true">🍽️</div>
      }
      <mat-card-content class="pt-3">
        <h3 class="m-0 font-serif text-xl font-bold leading-snug">{{ restaurant.nom }}</h3>
        <p class="mt-1 flex items-center gap-1 text-sm text-stone-600 dark:text-stone-300">
          <mat-icon class="text-base">place</mat-icon> {{ restaurant.ville }}
          @if (restaurant.cuisineType) { <span>· {{ restaurant.cuisineType }}</span> }
        </p>
        <div class="mt-2 flex items-center justify-between">
          <app-stars [value]="restaurant.noteMoyenne"></app-stars>
          <span class="text-xs text-stone-500">{{ restaurant.nombreReclamations }} réclamation(s)</span>
        </div>
      </mat-card-content>
    </mat-card>
  `,
})
export class RestaurantCardComponent {
  @Input({ required: true }) restaurant!: Restaurant;
}
