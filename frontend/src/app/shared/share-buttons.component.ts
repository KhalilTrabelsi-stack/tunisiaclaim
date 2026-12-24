import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-share-buttons',
  standalone: true,
  imports: [MatButtonModule],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-sm font-medium">Partager :</span>
      <button mat-stroked-button type="button" (click)="shareFacebook()">Facebook</button>
      <button mat-stroked-button type="button" (click)="shareWhatsApp()">WhatsApp</button>
      <button mat-stroked-button type="button" (click)="shareX()">X</button>
      <button mat-stroked-button type="button" (click)="copyLink()">Copier le lien</button>
    </div>
  `,
})
export class ShareButtonsComponent {
  @Input() title = 'Win Kol Chay';

  constructor(private readonly snackBar: MatSnackBar) {}

  private get url(): string {
    return window.location.href;
  }

  private open(shareUrl: string): void {
    window.open(shareUrl, '_blank', 'noopener,width=640,height=560');
  }

  shareFacebook(): void {
    this.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.url)}`);
  }

  shareWhatsApp(): void {
    this.open(`https://wa.me/?text=${encodeURIComponent(this.title + ' — ' + this.url)}`);
  }

  shareX(): void {
    this.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(this.title)}&url=${encodeURIComponent(this.url)}`);
  }

  copyLink(): void {
    navigator.clipboard?.writeText(this.url).then(
      () => this.snackBar.open('Lien copié', 'OK', { duration: 2000 }),
      () => this.snackBar.open('Copie impossible', 'OK', { duration: 2000 }),
    );
  }
}
