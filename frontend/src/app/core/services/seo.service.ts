import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Complaint, OnlineVendor, Restaurant } from '../models/models';
import { restaurantCategoryLabel } from '../constants/tunisia';

const DEFAULT_IMAGE = '/assets/og-default.svg';
const SITE = 'Win Kol Chay';

/**
 * Meta dynamiques (title, description, Open Graph, Twitter, canonical) —
 * exécutées aussi côté serveur SSR : les tags sont présents dans le HTML rendu.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  setHome(): void {
    this.apply(
      `${SITE} — Réclamations publiques restaurants & achats en ligne en Tunisie`,
      'Consultez et déposez des réclamations publiques sur les restaurants et les achats en ligne tunisiens : hygiène, arnaques, produits non reçus… Tout est public.',
      DEFAULT_IMAGE,
    );
  }

  setGeneric(pageTitle: string, description: string, image: string = DEFAULT_IMAGE): void {
    this.apply(`${pageTitle} — ${SITE}`, description, image);
  }

  setRestaurant(restaurant: Restaurant): void {
    const note = restaurant.noteMoyenne ? `${Number(restaurant.noteMoyenne).toFixed(1)}/5` : 'non noté';
    this.apply(
      `${restaurant.nom} (${restaurant.ville}) — avis et réclamations`,
      `${restaurant.nom} à ${restaurant.ville} : note ${note}, ${restaurant.nombreReclamations} réclamation(s) publiée(s). Consulte les avis et dépose la tienne sur Win Kol Chay.`,
      restaurant.photoUrl || DEFAULT_IMAGE,
    );
  }

  setVendor(vendor: OnlineVendor): void {
    const note = vendor.noteMoyenne ? `${Number(vendor.noteMoyenne).toFixed(1)}/5` : 'non noté';
    this.apply(
      `${vendor.nom} (${vendor.plateforme}) — réclamations clients`,
      `${vendor.nom} sur ${vendor.plateforme} : note ${note}, ${vendor.nombreReclamations} réclamation(s) publiée(s)${vendor.verifie ? ', vendeur vérifié' : ''}.`,
      vendor.photoUrl || DEFAULT_IMAGE,
    );
  }

  setComplaint(complaint: Complaint): void {
    const target = complaint.restaurantNom ?? complaint.vendorNom ?? 'une fiche';
    const category = complaint.categorieResto
      ? restaurantCategoryLabel(complaint.categorieResto)
      : (complaint.categorieProduit ?? '');
    const excerpt = complaint.description.slice(0, 180);
    this.apply(
      `Réclamation sur ${target} — ${category}`,
      `${excerpt}… Note ${complaint.note}/5, ${complaint.nombreConfirmations} confirmation(s). Lire et commenter sur Win Kol Chay.`,
      complaint.photoUrls[0] || DEFAULT_IMAGE,
    );
  }

  private apply(title: string, description: string, image: string): void {
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: SITE });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });
    this.setCanonical();
  }

  private setCanonical(): void {
    const href = this.document.location?.href?.split('#')[0] ?? '';
    if (!href || !href.startsWith('http')) return;
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href.split('?')[0]);
  }
}
