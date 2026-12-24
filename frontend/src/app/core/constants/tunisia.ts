import {
  PaymentMethod,
  ProductCategory,
  RestaurantCategory,
  VendorPlateforme,
} from '../models/models';

/** Les 24 gouvernorats tunisiens. */
export const GOVERNORATS: string[] = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
  'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Médenine', 'Monastir', 'Nabeul',
  'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];

export const CUISINE_TYPES: string[] = [
  'tunisienne', 'grillades', 'poissons', 'pizza', 'fast-food', 'café-brasserie',
  'pâtisserie', 'orientale', 'italienne', 'asiatique', 'autre',
];

export interface CategoryOption {
  value: string;
  label: string;
  icon: string;
  color: string;
}

/** Miroir de la table `categories` seedée en V5 (icônes = noms lucide, rendus Étape 8). */
export const RESTAURANT_CATEGORIES: CategoryOption[] = [
  { value: 'HYGIENE', label: 'Hygiène', icon: 'sparkles', color: '#E70013' },
  { value: 'NOURRITURE_AVARIEE', label: 'Nourriture avariée', icon: 'alert-triangle', color: '#E70013' },
  { value: 'SERVICE_LENT', label: 'Service lent', icon: 'timer', color: '#D97706' },
  { value: 'PRIX_ABUSIF', label: 'Prix abusif', icon: 'banknote', color: '#B45309' },
  { value: 'PERSONNEL_IMPOLI', label: 'Personnel impoli', icon: 'message-circle', color: '#7C3AED' },
  { value: 'COMMANDE_ERRONEE', label: 'Commande erronée', icon: 'clipboard-x', color: '#2563EB' },
  { value: 'AUTRE', label: 'Autre', icon: 'more-horizontal', color: '#6B7280' },
];

export const PRODUCT_CATEGORIES: CategoryOption[] = [
  { value: 'PRODUIT_NON_RECU', label: 'Produit non reçu', icon: 'package-x', color: '#E70013' },
  { value: 'PRODUIT_DIFFERENT', label: 'Produit différent de la photo', icon: 'replace', color: '#DC2626' },
  { value: 'PRODUIT_DEFECTUEUX', label: 'Produit défectueux', icon: 'wrench', color: '#D97706' },
  { value: 'RETARD_LIVRAISON', label: 'Retard de livraison', icon: 'truck', color: '#B45309' },
  { value: 'ARNAQUE', label: 'Arnaque / fraude', icon: 'shield-alert', color: '#991B1B' },
  { value: 'FAUSSE_PUBLICITE', label: 'Fausse publicité', icon: 'megaphone', color: '#7C3AED' },
  { value: 'SERVICE_CLIENT_INEXISTANT', label: 'Service client inexistant', icon: 'phone-off', color: '#2563EB' },
  { value: 'REFUS_REMBOURSEMENT', label: 'Refus de remboursement', icon: 'wallet', color: '#9333EA' },
  { value: 'PRODUIT_CONTREFAIT', label: 'Produit contrefait', icon: 'badge-x', color: '#BE185D' },
  { value: 'AUTRE', label: 'Autre', icon: 'more-horizontal', color: '#6B7280' },
];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'COD', label: 'Paiement à la livraison (COD)' },
  { value: 'FLOUCI', label: 'Flousi / eDinar' },
  { value: 'D17', label: 'D17' },
  { value: 'E_DINAR', label: 'E-Dinar' },
  { value: 'VIREMENT', label: 'Virement bancaire' },
  { value: 'ESPECES', label: 'Espèces' },
];

export const VENDOR_PLATEFORMES: { value: VendorPlateforme; label: string }[] = [
  { value: 'SITE_WEB', label: 'Site web' },
  { value: 'FACEBOOK', label: 'Facebook' },
  { value: 'INSTAGRAM', label: 'Instagram' },
  { value: 'TIKTOK', label: 'TikTok' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'BOUTIQUE_PHYSIQUE', label: 'Boutique physique' },
];

export function restaurantCategoryLabel(value?: RestaurantCategory): string {
  return RESTAURANT_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? '';
}

export function productCategoryLabel(value?: ProductCategory): string {
  return PRODUCT_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? '';
}

export function plateformeLabel(value?: VendorPlateforme): string {
  return VENDOR_PLATEFORMES.find((p) => p.value === value)?.label ?? value ?? '';
}
