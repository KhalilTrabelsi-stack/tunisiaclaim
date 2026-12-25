import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  GOVERNORATS, PAYMENT_METHODS, PRODUCT_CATEGORIES, RESTAURANT_CATEGORIES, VENDOR_PLATEFORMES,
} from '../../core/constants/tunisia';
import { OnlineVendor, Restaurant } from '../../core/models/models';
import { ComplaintService } from '../../core/services/complaint.service';
import { RestaurantService } from '../../core/services/restaurant.service';
import { VendorService } from '../../core/services/vendor.service';
import { StarsComponent } from '../../shared/stars.component';

interface SelectedFile { file: File; preview: string; }
type Mode = 'RESTAURANT' | 'PRODUIT';

@Component({
  selector: 'app-complaint-create',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatSelectModule, StarsComponent,
  ],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-8">
      <h1 class="text-3xl font-extrabold">
        Déposer une réclamation — {{ mode() === 'PRODUIT' ? 'Produit acheté en ligne' : 'Restaurant' }}
      </h1>
      <p class="text-stone-600 dark:text-stone-300">
        Ta réclamation part en <strong>modération</strong> avant publication (anti-diffamation).
        Reste factuel et joins jusqu'à 5 photos preuves
        {{ mode() === 'PRODUIT' ? '(produit, captures de conversation, preuve de paiement…)' : '' }}.
      </p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-800 sm:p-6">
        @if (mode() === 'RESTAURANT') {
          <div class="flex flex-wrap gap-2" role="group" aria-label="Type de restaurant">
            <button mat-raised-button type="button" [color]="restaurantChoice() === 'EXISTANT' ? 'primary' : undefined" (click)="restaurantChoice.set('EXISTANT')">Restaurant existant</button>
            <button mat-raised-button type="button" [color]="restaurantChoice() === 'NOUVEAU' ? 'primary' : undefined" (click)="restaurantChoice.set('NOUVEAU')">Nouveau restaurant (je saisis le nom)</button>
          </div>
          @if (restaurantChoice() === 'EXISTANT') {
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Restaurant concerné *</mat-label>
              <mat-select formControlName="restaurantId">
                @for (r of restaurants(); track r.id) { <mat-option [value]="r.id">{{ r.nom }} — {{ r.ville }}</mat-option> }
              </mat-select>
              <mat-hint>Liste limitée aux 100 premiers restaurants référencés.</mat-hint>
            </mat-form-field>
          } @else {
            <div class="grid gap-4 sm:grid-cols-2">
              <mat-form-field appearance="outline">
                <mat-label>Nom du restaurant *</mat-label>
                <input matInput formControlName="nouveauRestaurantNom" placeholder="Ex. Chez Sami, Snack El Baraka…">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Gouvernorat *</mat-label>
                <mat-select formControlName="nouveauRestaurantVille">
                  @for (g of governorates; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Adresse / emplacement</mat-label>
                <input matInput formControlName="nouveauRestaurantAdresse" placeholder="Rue, repère, quartier…">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Téléphone (optionnel)</mat-label>
                <input matInput formControlName="nouveauRestaurantTelephone" placeholder="+216 …">
              </mat-form-field>
            </div>
            <p class="text-xs text-stone-500">La fiche sera créée automatiquement s'il n'existe pas encore (même nom + même ville = réutilisée).</p>
          }
        } @else {
          <div class="flex flex-wrap gap-2" role="group" aria-label="Type de vendeur">
            <button mat-raised-button type="button" [color]="vendorChoice() === 'EXISTANT' ? 'primary' : undefined" (click)="vendorChoice.set('EXISTANT')">Vendeur existant</button>
            <button mat-raised-button type="button" [color]="vendorChoice() === 'NOUVEAU' ? 'primary' : undefined" (click)="vendorChoice.set('NOUVEAU')">Nouveau vendeur (je saisis le nom)</button>
          </div>
          @if (vendorChoice() === 'EXISTANT') {
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Vendeur concerné (site, page Facebook/Instagram/TikTok/WhatsApp, boutique) *</mat-label>
              <mat-select formControlName="vendorId">
                @for (v of vendors(); track v.id) { <mat-option [value]="v.id">{{ v.nom }} — {{ v.plateforme }}</mat-option> }
              </mat-select>
              <mat-hint>Liste limitée aux 100 premiers vendeurs référencés.</mat-hint>
            </mat-form-field>
          } @else {
            <div class="grid gap-4 sm:grid-cols-2">
              <mat-form-field appearance="outline">
                <mat-label>Nom de la page / boutique *</mat-label>
                <input matInput formControlName="nouveauVendeurNom" placeholder="Ex. Boutique Sami, Sneakers TN…">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Plateforme *</mat-label>
                <mat-select formControlName="nouveauVendeurPlateforme">
                  @for (p of plateformes; track p.value) { <mat-option [value]="p.value">{{ p.label }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Ville</mat-label>
                <mat-select formControlName="nouveauVendeurVille">
                  <mat-option value="">—</mat-option>
                  @for (g of governorates; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>URL (page/site, optionnel)</mat-label>
                <input matInput formControlName="nouveauVendeurUrl" placeholder="https://www.facebook.com/…">
              </mat-form-field>
            </div>
            <p class="text-xs text-stone-500">La fiche vendeur sera créée automatiquement si elle n'existe pas encore (même nom + plateforme = réutilisée).</p>
          }
        }

        <div class="grid gap-4 sm:grid-cols-2">
          @if (mode() === 'RESTAURANT') {
            <mat-form-field appearance="outline">
              <mat-label>Catégorie *</mat-label>
              <mat-select formControlName="categorieResto">
                @for (c of restaurantCategories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
          } @else {
            <mat-form-field appearance="outline">
              <mat-label>Catégorie *</mat-label>
              <mat-select formControlName="categorieProduit">
                @for (c of productCategories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
          }
          <mat-form-field appearance="outline">
            <mat-label>Ta note *</mat-label>
            <mat-select formControlName="note">
              @for (n of [1, 2, 3, 4, 5]; track n) { <mat-option [value]="n">{{ n }} / 5</mat-option> }
            </mat-select>
            <mat-hint><app-stars [value]="form.controls.note.value || 0" [showValue]="false"></app-stars></mat-hint>
          </mat-form-field>

          @if (mode() === 'RESTAURANT') {
            <mat-form-field appearance="outline">
              <mat-label>Date de visite</mat-label>
              <input matInput type="date" formControlName="dateVisite" [max]="today">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Montant payé (DT)</mat-label>
              <input matInput type="number" min="0" step="0.001" formControlName="montant">
            </mat-form-field>
          } @else {
            <mat-form-field appearance="outline">
              <mat-label>Nom du produit *</mat-label>
              <input matInput formControlName="produitNom" placeholder="Ex. sneakers « marque X » taille 42">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Mode de paiement *</mat-label>
              <mat-select formControlName="modePaiement">
                @for (m of paymentMethods; track m.value) { <mat-option [value]="m.value">{{ m.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Prix payé (DT)</mat-label>
              <input matInput type="number" min="0" step="0.001" formControlName="prixPaye">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Date d'achat</mat-label>
              <input matInput type="date" formControlName="dateAchat" [max]="today">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>As-tu contacté le vendeur ? *</mat-label>
              <mat-select formControlName="vendeurContacte">
                <mat-option value="true">Oui</mat-option>
                <mat-option value="false">Non</mat-option>
              </mat-select>
            </mat-form-field>
          }
        </div>

        @if (mode() === 'PRODUIT' && form.controls.vendeurContacte.value === 'true') {
          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Réponse obtenue du vendeur *</mat-label>
            <textarea matInput rows="3" formControlName="reponseVendeur"
              placeholder="Ex. « lu sans réponse depuis 2 semaines », « il promet un remboursement puis ne répond plus »…"></textarea>
        </mat-form-field>
        }

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Décris ton expérience * (20 caractères minimum)</mat-label>
          <textarea matInput rows="6" formControlName="description"></textarea>
          <mat-hint align="end">{{ form.controls.description.value.length }} / 5000</mat-hint>
          @if (form.controls.description.touched && form.controls.description.invalid) {
            <mat-error>Minimum 20 caractères — sois précis (faits, dates, montants…)</mat-error>
          }
        </mat-form-field>

        <div class="rounded-xl border border-dashed border-stone-300 p-4 dark:border-stone-600">
          <p class="font-semibold">Photos preuves (max 5, JPG/PNG/WEBP, 5 Mo chacune)</p>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple (change)="onFiles($event)" class="mt-2 block text-sm">
          @if (selected().length) {
            <div class="mt-3 flex flex-wrap gap-3">
              @for (s of selected(); track s.preview) {
                <figure class="m-0">
                  <img [src]="s.preview" [alt]="s.file.name" class="h-24 w-32 rounded-lg object-cover">
                  <figcaption class="max-w-[8rem] truncate text-xs">{{ s.file.name }}</figcaption>
                </figure>
              }
            </div>
          }
          @if (fileError()) { <p class="mt-2 text-sm text-tc-red">{{ fileError() }}</p> }
        </div>

        @if (formError()) { <p class="text-tc-red">{{ formError() }}</p> }
        <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          <mat-icon>send</mat-icon> {{ saving() ? 'Envoi…' : 'Envoyer en modération' }}
        </button>
      </form>
    </section>
  `,
})
export class ComplaintCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly restaurantService = inject(RestaurantService);
  private readonly vendorService = inject(VendorService);
  private readonly complaintService = inject(ComplaintService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly governorates = GOVERNORATS;
  readonly plateformes = VENDOR_PLATEFORMES;
  // Choix utilisateur par défaut : saisir le nom soi-même (restaurant / vendeur que je veux)
  readonly restaurantChoice = signal<'EXISTANT' | 'NOUVEAU'>('NOUVEAU');
  readonly vendorChoice = signal<'EXISTANT' | 'NOUVEAU'>('NOUVEAU');
  readonly restaurantCategories = RESTAURANT_CATEGORIES;
  readonly productCategories = PRODUCT_CATEGORIES;
  readonly paymentMethods = PAYMENT_METHODS;
  readonly today = new Date().toISOString().slice(0, 10);

  readonly mode = signal<Mode>('RESTAURANT');
  readonly restaurants = signal<Restaurant[]>([]);
  readonly vendors = signal<OnlineVendor[]>([]);
  readonly selected = signal<SelectedFile[]>([]);
  readonly fileError = signal('');
  readonly formError = signal('');
  readonly saving = signal(false);

  // Validateurs « requis » spécifiques au mode : vérifiés dans submit() (formError explicite).
  readonly form = this.fb.nonNullable.group({
    restaurantId: [''],
    nouveauRestaurantNom: [''],
    nouveauRestaurantVille: [''],
    nouveauRestaurantAdresse: [''],
    nouveauRestaurantTelephone: [''],
    vendorId: [''],
    nouveauVendeurNom: [''],
    nouveauVendeurPlateforme: [''],
    nouveauVendeurVille: [''],
    nouveauVendeurUrl: [''],
    categorieResto: [''],
    categorieProduit: [''],
    note: [3, [Validators.required, Validators.min(1), Validators.max(5)]],
    description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(5000)]],
    dateVisite: [''],
    montant: [null as number | null],
    produitNom: [''],
    prixPaye: [null as number | null],
    dateAchat: [''],
    modePaiement: [''],
    vendeurContacte: [''],
    reponseVendeur: [''],
  });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const type = params.get('type');
    if (type === 'PRODUIT') this.mode.set('PRODUIT');

    if (this.mode() === 'PRODUIT') {
      const vendorId = params.get('vendorId');
      this.vendorService.search({ size: 100 }).subscribe({
        next: (page) => {
          this.vendors.set(page.content);
          if (vendorId) this.form.patchValue({ vendorId });
        },
        error: () => this.formError.set('Impossible de charger la liste des vendeurs (backend injoignable ?).'),
      });
    } else {
      const restaurantId = params.get('restaurantId');
      this.restaurantService.search({ size: 100 }).subscribe({
        next: (page) => {
          this.restaurants.set(page.content);
          if (restaurantId) this.form.patchValue({ restaurantId });
        },
        error: () => this.formError.set('Impossible de charger la liste des restaurants (backend injoignable ?).'),
      });
    }
  }

  onFiles(event: Event): void {
    this.fileError.set('');
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const current = this.selected();
    if (current.length + files.length > 5) {
      this.fileError.set('Maximum 5 photos.');
      input.value = '';
      return;
    }
    for (const f of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
        this.fileError.set(`"${f.name}" : format non accepté (JPG/PNG/WEBP).`);
        input.value = '';
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        this.fileError.set(`"${f.name}" dépasse 5 Mo.`);
        input.value = '';
        return;
      }
    }
    this.selected.set([...current, ...files.map((f) => ({ file: f, preview: URL.createObjectURL(f) }))]);
    input.value = '';
  }

  submit(): void {
    if (this.form.controls.description.invalid) { this.form.markAllAsTouched(); return; }
    this.formError.set('');
    const v = this.form.getRawValue();
    const files = this.selected().map((s) => s.file);
    this.saving.set(true);

    if (this.mode() === 'RESTAURANT') {
      if (!v.categorieResto) return this.fail('Choisis une catégorie.');
      const base = {
        categorieResto: v.categorieResto,
        note: v.note,
        description: v.description.trim(),
        dateVisite: v.dateVisite || undefined,
        montant: v.montant ?? undefined,
      };
      if (this.restaurantChoice() === 'EXISTANT') {
        if (!v.restaurantId) return this.fail('Choisis le restaurant concerné ou bascule sur « Nouveau restaurant ».');
        this.complaintService.createRestaurant({ ...base, restaurantId: v.restaurantId }, files).subscribe(this.createdHandlers());
      } else {
        if (!v.nouveauRestaurantNom.trim()) return this.fail('Saisis le nom du restaurant.');
        if (!v.nouveauRestaurantVille) return this.fail('Choisis le gouvernorat du restaurant.');
        this.complaintService.createRestaurant({
          ...base,
          nouveauRestaurantNom: v.nouveauRestaurantNom.trim(),
          nouveauRestaurantVille: v.nouveauRestaurantVille,
          nouveauRestaurantAdresse: v.nouveauRestaurantAdresse.trim() || undefined,
          nouveauRestaurantTelephone: v.nouveauRestaurantTelephone.trim() || undefined,
        }, files).subscribe(this.createdHandlers());
      }
    } else {
      if (!v.categorieProduit) return this.fail('Choisis une catégorie.');
      if (!v.produitNom.trim()) return this.fail('Indique le nom du produit acheté.');
      if (!v.modePaiement) return this.fail('Indique le mode de paiement.');
      if (v.vendeurContacte === '') return this.fail('Indique si tu as contacté le vendeur.');
      const contacte = v.vendeurContacte === 'true';
      if (contacte && !v.reponseVendeur.trim()) return this.fail('Décris la réponse obtenue du vendeur.');
      const base = {
        categorieProduit: v.categorieProduit,
        note: v.note,
        description: v.description.trim(),
        produitNom: v.produitNom.trim(),
        prixPaye: v.prixPaye ?? undefined,
        dateAchat: v.dateAchat || undefined,
        modePaiement: v.modePaiement,
        vendeurContacte: contacte,
        reponseVendeur: contacte ? v.reponseVendeur.trim() : undefined,
      };
      if (this.vendorChoice() === 'EXISTANT') {
        if (!v.vendorId) return this.fail('Choisis le vendeur concerné ou bascule sur « Nouveau vendeur ».');
        this.complaintService.createProduct({ ...base, vendorId: v.vendorId }, files).subscribe(this.createdHandlers());
      } else {
        if (!v.nouveauVendeurNom.trim()) return this.fail('Saisis le nom de la page / boutique vendeur.');
        if (!v.nouveauVendeurPlateforme) return this.fail('Choisis la plateforme du vendeur.');
        this.complaintService.createProduct({
          ...base,
          nouveauVendeurNom: v.nouveauVendeurNom.trim(),
          nouveauVendeurPlateforme: v.nouveauVendeurPlateforme,
          nouveauVendeurVille: v.nouveauVendeurVille || undefined,
          nouveauVendeurUrl: v.nouveauVendeurUrl.trim() || undefined,
        }, files).subscribe(this.createdHandlers());
      }
    }
  }

  private createdHandlers() {
    return {
      next: () => {
        this.snackBar.open('Réclamation envoyée — elle sera publiée après modération.', 'OK', { duration: 4000 });
        void this.router.navigateByUrl('/account');
      },
      error: (e: { error?: { message?: string } }) => {
        this.saving.set(false);
        this.formError.set(e?.error?.message ?? 'Envoi impossible. Vérifie ta connexion et réessaie.');
      },
    };
  }

  private fail(message: string): void {
    this.saving.set(false);
    this.formError.set(message);
  }
}
