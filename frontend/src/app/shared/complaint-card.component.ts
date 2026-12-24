import { DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Complaint } from '../core/models/models';
import { productCategoryLabel, restaurantCategoryLabel } from '../core/constants/tunisia';
import { StarsComponent } from './stars.component';
import { StatusChipComponent } from './status-chip.component';

@Component({
  selector: 'app-complaint-card',
  standalone: true,
  imports: [DatePipe, RouterLink, MatCardModule, MatIconModule, StarsComponent, StatusChipComponent],
  template: `
    <mat-card class="tc-card h-full cursor-pointer hover:shadow-card" [routerLink]="['/complaints', complaint.id]">
      <mat-card-content class="pt-3">
        <div class="flex items-start justify-between gap-2">
          <h3 class="m-0 font-serif text-lg font-bold leading-snug">
            {{ complaint.type === 'RESTAURANT' ? complaint.restaurantNom : complaint.vendorNom }}
          </h3>
          <app-status-chip [statut]="complaint.statut"></app-status-chip>
        </div>
        <p class="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-stone-500">
          <span>{{ categoryLabel }}</span>
          <span>· {{ complaint.createdAt | date: 'dd/MM/yyyy' }}</span>
          <span>· par {{ complaint.auteurPrenom }} {{ complaint.auteurNom }}</span>
        </p>
        <app-stars [value]="complaint.note" [showValue]="false" class="mt-1 block"></app-stars>
        <p class="mt-2 line-clamp-3 text-sm text-stone-700 dark:text-stone-200">{{ complaint.description }}</p>
        <div class="mt-3 flex items-center gap-4 text-xs text-stone-500">
          <span class="flex items-center gap-1"><mat-icon class="text-sm">thumb_up</mat-icon> {{ complaint.nombreConfirmations }} « moi aussi »</span>
          <span class="flex items-center gap-1"><mat-icon class="text-sm">chat_bubble_outline</mat-icon> {{ complaint.nombreCommentaires }}</span>
          @if (complaint.photoUrls.length) {
            <span class="flex items-center gap-1"><mat-icon class="text-sm">photo_library</mat-icon> {{ complaint.photoUrls.length }} photo(s)</span>
          }
        </div>
      </mat-card-content>
    </mat-card>
  `,
})
export class ComplaintCardComponent {
  @Input({ required: true }) complaint!: Complaint;

  get categoryLabel(): string {
    return this.complaint.type === 'RESTAURANT'
      ? restaurantCategoryLabel(this.complaint.categorieResto)
      : productCategoryLabel(this.complaint.categorieProduit);
  }
}
