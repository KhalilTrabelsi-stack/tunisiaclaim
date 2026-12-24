import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { productCategoryLabel, restaurantCategoryLabel } from '../../core/constants/tunisia';
import { Complaint, ComplaintComment, OfficialResponseView } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { ComplaintService } from '../../core/services/complaint.service';
import { SeoService } from '../../core/services/seo.service';
import { ShareButtonsComponent } from '../../shared/share-buttons.component';
import { StarsComponent } from '../../shared/stars.component';
import { StatusChipComponent } from '../../shared/status-chip.component';

@Component({
  selector: 'app-complaint-detail',
  standalone: true,
  imports: [
    DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatProgressSpinnerModule, ShareButtonsComponent, StarsComponent, StatusChipComponent,
  ],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-16"><mat-spinner></mat-spinner></div>
    } @else if (error() || !complaint()) {
      <section class="mx-auto max-w-4xl px-4 py-10"><p>Réclamation introuvable (ou en attente de modération).</p></section>
    } @else {
      <section class="mx-auto max-w-4xl px-4 py-8">
        <a mat-button routerLink="/complaints">← Toutes les réclamations</a>

        <mat-card class="tc-card mt-3">
          <mat-card-content>
            <div class="flex flex-wrap items-start justify-between gap-2">
              <h1 class="m-0 text-2xl font-extrabold">
                {{ complaint()!.type === 'RESTAURANT' ? complaint()!.restaurantNom : complaint()!.vendorNom }}
              </h1>
              <app-status-chip [statut]="complaint()!.statut"></app-status-chip>
            </div>
            <p class="mt-1 text-sm text-stone-500">
              {{ categoryLabel }} · {{ complaint()!.createdAt | date: 'dd/MM/yyyy à HH:mm' }} · par {{ complaint()!.auteurPrenom }} {{ complaint()!.auteurNom }}
            </p>
            <app-stars [value]="complaint()!.note" class="mt-1 block"></app-stars>

            <div class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600 dark:text-stone-300">
              @if (complaint()!.dateVisite) { <span>Visite : {{ complaint()!.dateVisite | date: 'dd/MM/yyyy' }}</span> }
              @if (complaint()!.montant != null) { <span>Payé : {{ complaint()!.montant }} DT</span> }
              @if (complaint()!.produitNom) { <span>Produit : {{ complaint()!.produitNom }}</span> }
              @if (complaint()!.prixPaye != null) { <span>Prix payé : {{ complaint()!.prixPaye }} DT</span> }
              @if (complaint()!.dateAchat) { <span>Achat : {{ complaint()!.dateAchat | date: 'dd/MM/yyyy' }}</span> }
              @if (complaint()!.modePaiement) { <span>Paiement : {{ complaint()!.modePaiement }}</span> }
              @if (complaint()!.vendeurContacte != null) {
                <span>Vendeur contacté : {{ complaint()!.vendeurContacte ? 'oui' : 'non' }}</span>
              }
            </div>

            <p class="mt-4 whitespace-pre-line">{{ complaint()!.description }}</p>

            @if (complaint()!.photoUrls.length) {
              <h2 class="mt-6 font-bold">Photos preuves ({{ complaint()!.photoUrls.length }})</h2>
              <div class="mt-2 flex flex-wrap gap-3">
                @for (url of complaint()!.photoUrls; track url) {
                  <button type="button" class="rounded-lg p-0" (click)="selectedPhoto.set(url)" [attr.aria-label]="'Agrandir la photo'">
                    <img [src]="url" alt="Photo preuve" class="h-28 w-40 rounded-lg object-cover hover:opacity-90" loading="lazy">
                  </button>
                }
              </div>
              @if (selectedPhoto()) {
                <img [src]="selectedPhoto()" alt="Photo preuve agrandie" class="mt-3 max-h-[32rem] w-full rounded-xl object-contain">
              }
            }

            <div class="mt-6 flex flex-wrap items-center gap-3">
              @if (auth.isLoggedIn()) {
                <button mat-raised-button [color]="complaint()!.confirmeParMoi ? undefined : 'primary'" (click)="toggleConfirm()">
                  👍 Moi aussi ({{ complaint()!.nombreConfirmations }})
                </button>
              } @else {
                <a mat-raised-button color="primary" routerLink="/auth/login">👍 Moi aussi — connecte-toi</a>
              }
              <app-share-buttons [title]="shareTitle"></app-share-buttons>
            </div>

            @if (isMine()) {
              <div class="mt-4 flex flex-wrap gap-2 border-t border-stone-200 pt-4 dark:border-stone-700">
                <span class="text-sm font-medium">C'est ta réclamation :</span>
                @if (complaint()!.statut === 'PUBLIEE') {
                  <button mat-stroked-button (click)="resolveMine()">Marquer résolue</button>
                }
                <button mat-stroked-button color="warn" (click)="deleteMine()">Supprimer</button>
              </div>
            }
          </mat-card-content>
        </mat-card>

        @if (officials().length) {
          <section class="mt-6">
            <h2 class="text-xl font-bold">Réponse(s) officielle(s)</h2>
            @for (o of officials(); track o.id) {
              <mat-card class="tc-card mt-3 border-l-4 !border-l-tc-red">
                <mat-card-content>
                  <p class="whitespace-pre-line">{{ o.message }}</p>
                  <p class="text-xs text-stone-500">{{ o.createdAt | date: 'dd/MM/yyyy HH:mm' }} — réponse du professionnel</p>
                </mat-card-content>
              </mat-card>
            }
          </section>
        }

        @if (auth.currentUser()?.role === 'VENDEUR') {
          <mat-card class="tc-card mt-6">
            <mat-card-content>
              <p class="font-semibold">Répondre officiellement (propriétaire de la fiche uniquement)</p>
              <form [formGroup]="officialForm" (ngSubmit)="submitOfficial()" class="mt-2 space-y-3">
                <mat-form-field appearance="outline" class="w-full">
                  <textarea matInput rows="3" formControlName="message" placeholder="Bonjour, nous avons pris connaissance…"></textarea>
                </mat-form-field>
                <button mat-raised-button color="primary" type="submit" [disabled]="officialForm.invalid">Publier la réponse</button>
              </form>
            </mat-card-content>
          </mat-card>
        }

        <section class="mt-8">
          <h2 class="text-xl font-bold">Commentaires ({{ comments().length }})</h2>
          <div class="mt-3 space-y-3">
            @for (cm of comments(); track cm.id) {
              <mat-card class="tc-card">
                <mat-card-content>
                  <p class="text-sm font-semibold">{{ cm.auteurPrenom }} {{ cm.auteurNom }}
                    <span class="font-normal text-stone-500">· {{ cm.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span></p>
                  <p class="mt-1 whitespace-pre-line">{{ cm.texte }}</p>
                </mat-card-content>
              </mat-card>
            }
            @if (!comments().length) { <p class="text-stone-600 dark:text-stone-300">Aucun commentaire pour le moment.</p> }
          </div>

          @if (auth.isLoggedIn()) {
            <form [formGroup]="commentForm" (ngSubmit)="submitComment()" class="mt-4 space-y-3">
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Ajouter un commentaire</mat-label>
                <textarea matInput rows="3" formControlName="texte"></textarea>
              </mat-form-field>
              <button mat-raised-button color="primary" type="submit" [disabled]="commentForm.invalid">Commenter</button>
            </form>
          } @else {
            <p class="mt-4"><a mat-button color="primary" routerLink="/auth/login">Connecte-toi pour commenter</a></p>
          }
        </section>

        @if (auth.isLoggedIn()) {
          <div class="mt-8">
            @if (!reportOpen()) {
              <button mat-button color="warn" (click)="reportOpen.set(true)">Signaler un abus</button>
            } @else {
              <form [formGroup]="reportForm" (ngSubmit)="submitReport()" class="space-y-3">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Pourquoi cette réclamation est-elle abusive ?</mat-label>
                  <input matInput formControlName="raison">
                </mat-form-field>
                <button mat-raised-button color="warn" type="submit" [disabled]="reportForm.invalid">Envoyer le signalement</button>
              </form>
            }
          </div>
        }
      </section>
    }
  `,
})
export class ComplaintDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly complaintService = inject(ComplaintService);
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly complaint = signal<Complaint | null>(null);
  readonly comments = signal<ComplaintComment[]>([]);
  readonly officials = signal<OfficialResponseView[]>([]);
  readonly selectedPhoto = signal<string | null>(null);
  readonly reportOpen = signal(false);

  readonly commentForm = this.fb.nonNullable.group({
    texte: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(2000)]],
  });
  readonly officialForm = this.fb.nonNullable.group({
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(3000)]],
  });
  readonly reportForm = this.fb.nonNullable.group({
    raison: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error.set(true); this.loading.set(false); return; }
    forkJoin({
      complaint: this.complaintService.getById(id),
      comments: this.complaintService.listComments(id),
      officials: this.complaintService.listOfficialResponses(id),
    }).subscribe({
      next: ({ complaint, comments, officials }) => {
        this.complaint.set(complaint);
        this.comments.set(comments);
        this.officials.set(officials);
        this.loading.set(false);
        this.seo.setComplaint(complaint);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  get categoryLabel(): string {
    const c = this.complaint();
    if (!c) return '';
    return c.type === 'RESTAURANT'
      ? restaurantCategoryLabel(c.categorieResto)
      : productCategoryLabel(c.categorieProduit);
  }

  get shareTitle(): string {
    const c = this.complaint();
    const target = c?.restaurantNom ?? c?.vendorNom ?? 'Réclamation';
    return `Réclamation sur ${target} — TunisiaClaim`;
  }

  isMine(): boolean {
    const c = this.complaint();
    return !!c && this.auth.currentUser()?.id === c.userId;
  }

  toggleConfirm(): void {
    const c = this.complaint();
    if (!c) return;
    this.complaintService.toggleConfirmation(c.id).subscribe({
      next: (r) => this.complaint.update((cur) => cur ? { ...cur, confirmeParMoi: r.confirme, nombreConfirmations: r.nombreConfirmations } : cur),
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  submitComment(): void {
    const c = this.complaint();
    if (!c || this.commentForm.invalid) return;
    this.complaintService.addComment(c.id, this.commentForm.getRawValue().texte.trim()).subscribe({
      next: (comment) => {
        this.comments.update((list) => [...list, comment]);
        this.commentForm.reset();
        this.complaint.update((cur) => cur ? { ...cur, nombreCommentaires: cur.nombreCommentaires + 1 } : cur);
      },
      error: () => this.snackBar.open('Commentaire impossible (modération ?)', 'OK', { duration: 2500 }),
    });
  }

  submitOfficial(): void {
    const c = this.complaint();
    if (!c || this.officialForm.invalid) return;
    this.complaintService.addOfficialResponse(c.id, this.officialForm.getRawValue().message.trim()).subscribe({
      next: (o) => {
        this.officials.update((list) => [...list, o]);
        this.officialForm.reset();
        this.snackBar.open('Réponse officielle publiée', 'OK', { duration: 2500 });
      },
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Seul le propriétaire peut répondre', 'OK', { duration: 3000 }),
    });
  }

  submitReport(): void {
    const c = this.complaint();
    if (!c || this.reportForm.invalid) return;
    this.complaintService.reportAbuse(c.id, this.reportForm.getRawValue().raison.trim()).subscribe({
      next: () => {
        this.reportOpen.set(false);
        this.snackBar.open('Signalement envoyé à la modération', 'OK', { duration: 2500 });
      },
      error: () => this.snackBar.open('Signalement impossible', 'OK', { duration: 2000 }),
    });
  }

  resolveMine(): void {
    const c = this.complaint();
    if (!c) return;
    this.complaintService.resolveMine(c.id).subscribe({
      next: (updated) => this.complaint.set(updated),
      error: () => this.snackBar.open('Action impossible', 'OK', { duration: 2000 }),
    });
  }

  deleteMine(): void {
    const c = this.complaint();
    if (!c || !confirm('Supprimer définitivement cette réclamation ?')) return;
    this.complaintService.deleteMine(c.id).subscribe({
      next: () => void this.router.navigateByUrl('/account'),
      error: () => this.snackBar.open('Suppression impossible', 'OK', { duration: 2000 }),
    });
  }
}
