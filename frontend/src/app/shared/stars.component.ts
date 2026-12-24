import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-stars',
  standalone: true,
  template: `
    <span class="inline-flex items-center gap-1" [attr.aria-label]="'Note ' + value + ' sur 5'">
      <span class="tracking-tight">
        @for (i of [1, 2, 3, 4, 5]; track i) {
          <span [class]="i <= rounded ? 'text-amber-500' : 'text-stone-300'">&#9733;</span>
        }
      </span>
      @if (showValue) {
        <span class="text-sm font-medium">{{ valueLabel }}</span>
      }
    </span>
  `,
})
export class StarsComponent {
  @Input() value = 0;
  @Input() showValue = true;

  get rounded(): number {
    return Math.round(this.value);
  }

  get valueLabel(): string {
    return this.value ? this.value.toFixed(1).replace('.', ',') : '—';
  }
}
