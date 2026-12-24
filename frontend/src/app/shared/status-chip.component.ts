import { Component, Input } from '@angular/core';
import { ComplaintStatus } from '../core/models/models';

@Component({
  selector: 'app-status-chip',
  standalone: true,
  template: `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold {{ classes }}">{{ label }}</span>`,
})
export class StatusChipComponent {
  @Input() statut: ComplaintStatus = 'PUBLIEE';

  get label(): string {
    return {
      EN_ATTENTE: 'En attente',
      PUBLIEE: 'Publiée',
      RESOLUE: 'Résolue',
      REJETEE: 'Rejetée',
    }[this.statut];
  }

  get classes(): string {
    return {
      EN_ATTENTE: 'bg-amber-100 text-amber-900',
      PUBLIEE: 'bg-emerald-100 text-emerald-900',
      RESOLUE: 'bg-sky-100 text-sky-900',
      REJETEE: 'bg-red-100 text-red-900',
    }[this.statut];
  }
}
