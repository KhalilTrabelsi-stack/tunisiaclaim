import { Component, Input } from '@angular/core';

/** Cartes fantômes pendant les chargements (remplace les spinners centrés). */
@Component({
  selector: 'app-skeleton-cards',
  standalone: true,
  template: `
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      @for (i of items; track i) {
        <div class="tc-card overflow-hidden rounded-xl">
          <div class="skeleton h-40 w-full"></div>
          <div class="space-y-2 p-4">
            <div class="skeleton h-5 w-2/3 rounded"></div>
            <div class="skeleton h-4 w-1/2 rounded"></div>
            <div class="skeleton h-4 w-3/4 rounded"></div>
          </div>
        </div>
      }
    </div>
  `,
})
export class SkeletonCardsComponent {
  @Input() count = 6;

  get items(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
