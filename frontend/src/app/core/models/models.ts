export type Role = 'CLIENT' | 'VENDEUR' | 'ADMIN';
export type ComplaintType = 'RESTAURANT' | 'PRODUIT';
export type ComplaintStatus = 'EN_ATTENTE' | 'PUBLIEE' | 'RESOLUE' | 'REJETEE';
export type RestaurantCategory =
  | 'HYGIENE' | 'NOURRITURE_AVARIEE' | 'SERVICE_LENT' | 'PRIX_ABUSIF'
  | 'PERSONNEL_IMPOLI' | 'COMMANDE_ERRONEE' | 'AUTRE';
export type ProductCategory =
  | 'PRODUIT_NON_RECU' | 'PRODUIT_DIFFERENT' | 'PRODUIT_DEFECTUEUX' | 'RETARD_LIVRAISON'
  | 'ARNAQUE' | 'FAUSSE_PUBLICITE' | 'SERVICE_CLIENT_INEXISTANT'
  | 'REFUS_REMBOURSEMENT' | 'PRODUIT_CONTREFAIT' | 'AUTRE';
export type PaymentMethod = 'COD' | 'FLOUCI' | 'D17' | 'E_DINAR' | 'VIREMENT' | 'ESPECES';
export type VendorPlateforme =
  | 'SITE_WEB' | 'FACEBOOK' | 'INSTAGRAM' | 'TIKTOK' | 'WHATSAPP' | 'BOUTIQUE_PHYSIQUE';

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface User {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  ville?: string;
  role: Role;
  avatarUrl?: string;
  banni?: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Restaurant {
  id: string;
  nom: string;
  ville: string;
  adresse?: string;
  latitude?: number;
  longitude?: number;
  telephone?: string;
  cuisineType?: string;
  description?: string;
  horairesJson?: Record<string, string>;
  photoUrl?: string;
  noteMoyenne: number;
  nombreReclamations: number;
  ownerId?: string;
  createdAt: string;
}

export interface OnlineVendor {
  id: string;
  nom: string;
  plateforme: VendorPlateforme;
  url?: string;
  description?: string;
  ville?: string;
  photoUrl?: string;
  noteMoyenne: number;
  nombreReclamations: number;
  verifie: boolean;
  verificationDemandee?: boolean;
  ownerId?: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  userId: string;
  auteurNom: string;
  auteurPrenom: string;
  type: ComplaintType;
  restaurantId?: string;
  restaurantNom?: string;
  vendorId?: string;
  vendorNom?: string;
  note: number;
  description: string;
  categorieResto?: RestaurantCategory;
  dateVisite?: string;
  montant?: number;
  categorieProduit?: ProductCategory;
  produitNom?: string;
  prixPaye?: number;
  dateAchat?: string;
  modePaiement?: PaymentMethod;
  vendeurContacte?: boolean;
  reponseVendeur?: string;
  statut: ComplaintStatus;
  photoUrls: string[];
  nombreConfirmations: number;
  nombreCommentaires: number;
  confirmeParMoi: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintComment {
  id: string;
  userId: string;
  auteurPrenom: string;
  auteurNom: string;
  texte: string;
  createdAt: string;
}

export interface OfficialResponseView {
  id: string;
  message: string;
  createdAt: string;
}

export interface ConfirmationResult {
  confirme: boolean;
  nombreConfirmations: number;
}

export interface Favorite {
  id: string;
  type: 'RESTAURANT' | 'VENDOR';
  targetId: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  message: string;
  complaintId?: string;
  lue: boolean;
  createdAt: string;
}

export interface PublicStats {
  totalUtilisateurs: number;
  totalRestaurants: number;
  totalVendeurs: number;
  reclamationsPubliees: number;
  reclamationsEnAttente: number;
  reclamationsResolues: number;
  reclamationsRejetees: number;
}

export interface CountItem { label: string; valeur: number; }
export interface TimelinePoint { jour: string; nombre: number; }

export interface AdminOverview extends PublicStats {
  utilisateursClients: number;
  utilisateursVendeurs: number;
  signalementsEnAttente: number;
  verificationsEnAttente: number;
  parCategorie: CountItem[];
  timeline30j: TimelinePoint[];
}

export interface OwnedItem {
  id: string;
  nom: string;
  type: 'RESTAURANT' | 'VENDOR';
  noteMoyenne: number;
  nombreReclamations: number;
}

export interface VendorOverview {
  totalRecues: number;
  enAttente: number;
  publiees: number;
  resolues: number;
  rejetees: number;
  restaurants: OwnedItem[];
  vendeurs: OwnedItem[];
  timeline30j: TimelinePoint[];
}

export interface AbuseReport {
  id: string;
  complaintId: string;
  raison: string;
  traite: boolean;
  auteurEmail: string;
  createdAt: string;
}

export interface ComplaintCategory {
  id: string;
  type: string;
  nom: string;
  libelle?: string;
  icone?: string;
  couleur?: string;
  ordre: number;
}
