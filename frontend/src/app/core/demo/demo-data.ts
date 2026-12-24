import {
  AbuseReport, AppNotification, Complaint, ComplaintCategory, Favorite,
  OnlineVendor, Restaurant, User,
} from '../models/models';
import { PAYMENT_METHODS, PRODUCT_CATEGORIES, RESTAURANT_CATEGORIES } from '../constants/tunisia';

/**
 * Jeu de données 100 % fictif du mode démo (aucune entreprise réelle).
 * Muté en mémoire par l'interceptor démo le temps de la session navigateur.
 */

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

export const DEMO_USERS: User[] = [
  { id: 'admin-demo', email: 'admin@demo.tn', nom: 'Admin', prenom: 'TunisiaClaim', ville: 'Tunis', role: 'ADMIN', createdAt: '2026-01-05T09:00:00Z' },
  { id: 'client-demo', email: 'client@demo.tn', nom: 'Trabelsi', prenom: 'Mohamed', ville: 'Sfax', role: 'CLIENT', createdAt: '2026-03-12T10:00:00Z' },
  { id: 'vendeur-demo', email: 'vendeur@demo.tn', nom: 'Ben Salah', prenom: 'Sami', ville: 'Tunis', role: 'VENDEUR', createdAt: '2026-02-20T08:00:00Z' },
  { id: 'user-4', email: 'fatma.benali@demo.tn', nom: 'Ben Ali', prenom: 'Fatma', ville: 'Sousse', role: 'CLIENT', createdAt: '2026-06-01T12:00:00Z' },
  { id: 'user-5', email: 'yassine.h@demo.tn', nom: 'Haddad', prenom: 'Yassine', ville: 'Nabeul', role: 'CLIENT', banni: true, createdAt: '2026-07-15T12:00:00Z' },
];

export const DEMO_RESTAURANTS: Restaurant[] = [
  {
    id: 'resto-1', nom: 'Le Palmier d\'Or', ville: 'Sfax', adresse: '12 avenue Habib Bourguiba, Sfax',
    latitude: 34.74, longitude: 10.76, telephone: '+216 74 200 100', cuisineType: 'tunisienne',
    description: 'Cuisine tunisienne traditionnelle, couscous du vendredi et grillades. Fiche fictive de démonstration.',
    horairesJson: { 'Lun–Sam': '09:00–23:00', Dimanche: '10:00–22:00' },
    photoUrl: img('photo-1517248135467-4c7edcad34c4'), noteMoyenne: 2.4, nombreReclamations: 14,
    ownerId: 'vendeur-demo', createdAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'resto-2', nom: 'Saveurs du Lac', ville: 'Ariana', adresse: 'Résidence Les Jasmins, Ariana',
    latitude: 36.86, longitude: 10.19, telephone: '+216 70 300 200', cuisineType: 'grillades',
    description: 'Grillades et poissons frais face au lac. Fiche fictive de démonstration.',
    horairesJson: { 'Tous les jours': '11:00–23:30' },
    photoUrl: img('photo-1555396273-367ea4eb4db5'), noteMoyenne: 4.6, nombreReclamations: 3,
    ownerId: 'vendeur-demo', createdAt: '2026-02-02T09:00:00Z',
  },
  {
    id: 'resto-3', nom: 'Café des Oliviers', ville: 'Sousse', adresse: 'Corniche, Sousse',
    latitude: 35.82, longitude: 10.63, telephone: '+216 73 400 300', cuisineType: 'café-brasserie',
    description: 'Café et snacks face à la mer, terrasse prisée le soir. Fiche fictive de démonstration.',
    horairesJson: { 'Tous les jours': '07:00–00:00' },
    photoUrl: img('photo-1554118811-1e0d58224f24'), noteMoyenne: 3.8, nombreReclamations: 6,
    createdAt: '2026-02-03T09:00:00Z',
  },
  {
    id: 'resto-4', nom: 'Dar Couscous', ville: 'Tunis', adresse: '5 rue de la Médina, Tunis',
    latitude: 36.8, longitude: 10.18, telephone: '+216 71 500 400', cuisineType: 'tunisienne',
    description: 'Couscous et plats maison dans la médina. Fiche fictive de démonstration.',
    horairesJson: { 'Lun–Sam': '11:00–22:00' },
    photoUrl: img('photo-1540189549336-e6e99c6293fe'), noteMoyenne: 4.2, nombreReclamations: 4,
    createdAt: '2026-02-04T09:00:00Z',
  },
  {
    id: 'resto-5', nom: 'Pizza Nabeul Express', ville: 'Nabeul', adresse: 'Avenue Bourguiba, Nabeul',
    telephone: '+216 72 600 500', cuisineType: 'pizza',
    description: 'Pizzas au feu de bois et livraison locale. Fiche fictive de démonstration.',
    horairesJson: { 'Tous les jours': '11:30–23:00' },
    photoUrl: img('photo-1513104890138-7c749659a591'), noteMoyenne: 1.9, nombreReclamations: 21,
    createdAt: '2026-02-05T09:00:00Z',
  },
  {
    id: 'resto-6', nom: 'Le Jardin de Monastir', ville: 'Monastir', adresse: 'Front de mer, Monastir',
    latitude: 35.77, longitude: 10.82, telephone: '+216 73 700 600', cuisineType: 'poissons',
    description: 'Poissons frais et fruits de mer en terrasse. Fiche fictive de démonstration.',
    horairesJson: { 'Tous les jours': '11:00–22:30' },
    photoUrl: img('photo-1414235077428-338989a2e8c0'), noteMoyenne: 4.9, nombreReclamations: 1,
    createdAt: '2026-02-06T09:00:00Z',
  },
];

export const DEMO_VENDORS: OnlineVendor[] = [
  {
    id: 'vend-1', nom: 'Boutique El Baraka (démo)', plateforme: 'FACEBOOK',
    url: 'https://www.facebook.com/boutique.elbaraka.demo', ville: 'Tunis',
    description: 'Mode et accessoires vendus via page Facebook, paiement à la livraison. Page fictive de démonstration.',
    noteMoyenne: 2.1, nombreReclamations: 18, verifie: false, verificationDemandee: true,
    ownerId: 'vendeur-demo', createdAt: '2026-03-01T09:00:00Z',
  },
  {
    id: 'vend-2', nom: 'Souk Phone TN (démo)', plateforme: 'INSTAGRAM',
    url: 'https://www.instagram.com/soukphone.tn.demo', ville: 'Sfax',
    description: 'Téléphones et accessoires reconditionnés. Compte fictif de démonstration.',
    noteMoyenne: 3.4, nombreReclamations: 7, verifie: true,
    ownerId: 'vendeur-demo', createdAt: '2026-03-02T09:00:00Z',
  },
  {
    id: 'vend-3', nom: 'MegaStoreTN (démo)', plateforme: 'SITE_WEB',
    url: 'https://www.megastoretn.example', ville: 'Ariana',
    description: 'Électroménager en ligne, paiement e-Dinar/D17. Site fictif de démonstration.',
    noteMoyenne: 4.7, nombreReclamations: 2, verifie: true,
    createdAt: '2026-03-03T09:00:00Z',
  },
  {
    id: 'vend-4', nom: 'Sneakers Discount 216 (démo)', plateforme: 'TIKTOK',
    url: 'https://www.tiktok.com/@sneakersdiscount216.demo', ville: 'Tunis',
    description: 'Baskets en promotion via vidéos TikTok. Compte fictif de démonstration.',
    noteMoyenne: 1.6, nombreReclamations: 26, verifie: false,
    createdAt: '2026-03-04T09:00:00Z',
  },
  {
    id: 'vend-5', nom: 'Parfums du Sud (démo)', plateforme: 'WHATSAPP',
    url: 'https://wa.me/21600000000', ville: 'Gabès',
    description: 'Parfums et produits de beauté, commande par WhatsApp. Numéro fictif de démonstration.',
    noteMoyenne: 4.1, nombreReclamations: 5, verifie: false,
    createdAt: '2026-03-05T09:00:00Z',
  },
];

function complaint(partial: Partial<Complaint> & Pick<Complaint, 'id' | 'type'>): Complaint {
  return {
    userId: 'user-4', auteurNom: 'Ben Ali', auteurPrenom: 'Fatma',
    note: 2, description: '', statut: 'PUBLIEE',
    photoUrls: [], nombreConfirmations: 0, nombreCommentaires: 0, confirmeParMoi: false,
    createdAt: '2026-12-10T10:00:00Z', updatedAt: '2026-12-10T10:00:00Z',
    ...partial,
  };
}

export const DEMO_COMPLAINTS: Complaint[] = [
  complaint({
    id: 'c-1', type: 'RESTAURANT', restaurantId: 'resto-1', restaurantNom: 'Le Palmier d\'Or',
    categorieResto: 'HYGIENE', note: 1, dateVisite: '2026-12-08', montant: 68,
    description: 'Tables collantes, toilettes dans un état lamentable et une serviette visiblement déjà utilisée sur notre table. Le serveur a minimisé le problème malgré nos photos.',
    photoUrls: [img('photo-1556910103-1c02745aae4d')], nombreConfirmations: 12, nombreCommentaires: 3,
    createdAt: '2026-12-09T18:00:00Z',
  }),
  complaint({
    id: 'c-2', type: 'RESTAURANT', restaurantId: 'resto-1', restaurantNom: 'Le Palmier d\'Or',
    userId: 'client-demo', auteurNom: 'Trabelsi', auteurPrenom: 'Mohamed',
    categorieResto: 'SERVICE_LENT', note: 2, dateVisite: '2026-12-15', montant: 45.5,
    description: '45 minutes d\'attente pour deux plats simples, salle presque vide à 20h. Aucune excuse du personnel malgré notre remarque polie au comptoir.',
    nombreConfirmations: 5, nombreCommentaires: 1, createdAt: '2026-12-16T09:00:00Z',
  }),
  complaint({
    id: 'c-3', type: 'RESTAURANT', restaurantId: 'resto-5', restaurantNom: 'Pizza Nabeul Express',
    categorieResto: 'PRIX_ABUSIF', note: 1, dateVisite: '2026-12-18', montant: 38,
    description: 'Menu affiché à 29 DT mais 38 DT facturés à l\'addition, sans explication. « C\'est le prix du week-end » m\'a répondu le caissier.',
    photoUrls: [img('photo-1513104890138-7c749659a591')], nombreConfirmations: 19, nombreCommentaires: 4,
    createdAt: '2026-12-19T12:00:00Z',
  }),
  complaint({
    id: 'c-4', type: 'RESTAURANT', restaurantId: 'resto-2', restaurantNom: 'Saveurs du Lac',
    categorieResto: 'NOURRITURE_AVARIEE', note: 2, dateVisite: '2026-12-02', montant: 92,
    description: 'Le poisson grillé avait une odeur désagréable et un goût douteux. Le manager a proposé de le remplacer mais le plat est resté presque intact sur la table.',
    statut: 'RESOLUE', nombreConfirmations: 3, nombreCommentaires: 2, createdAt: '2026-12-03T11:00:00Z',
  }),
  complaint({
    id: 'c-5', type: 'PRODUIT', vendorId: 'vend-4', vendorNom: 'Sneakers Discount 216 (démo)',
    categorieProduit: 'PRODUIT_NON_RECU', produitNom: 'Baskets « Air Max style » taille 42', prixPaye: 179,
    dateAchat: '2026-11-28', modePaiement: 'COD', vendeurContacte: true,
    reponseVendeur: 'Le vendeur a répondu « votre commande est en route » pendant 10 jours, puis plus aucune réponse sur TikTok ni WhatsApp.',
    note: 1,
    description: 'Commande payée à la livraison… sauf que le livreur ne s\'est jamais présenté et le vendeur a ensuite bloqué mes messages. 179 DT perdus.',
    nombreConfirmations: 24, nombreCommentaires: 5, createdAt: '2026-12-11T15:00:00Z',
  }),
  complaint({
    id: 'c-6', type: 'PRODUIT', vendorId: 'vend-1', vendorNom: 'Boutique El Baraka (démo)',
    userId: 'client-demo', auteurNom: 'Trabelsi', auteurPrenom: 'Mohamed',
    categorieProduit: 'PRODUIT_DIFFERENT', produitNom: 'Robe d\'été fleurie (photo Instagram)', prixPaye: 85,
    dateAchat: '2026-12-05', modePaiement: 'FLOUCI', vendeurContacte: true,
    reponseVendeur: 'Elle m\'a dit que « la couleur peut varier selon l\'écran », sans proposer ni échange ni remboursement.',
    note: 2,
    description: 'La robe reçue n\'a rien à voir avec la photo : tissu différent, coupe différente et coutures bâclées. Refus d\'échange après 3 relances.',
    photoUrls: [img('photo-1595777457583-95e059d581b8')], nombreConfirmations: 8, nombreCommentaires: 2,
    createdAt: '2026-12-12T10:00:00Z',
  }),
  complaint({
    id: 'c-7', type: 'PRODUIT', vendorId: 'vend-2', vendorNom: 'Souk Phone TN (démo)',
    categorieProduit: 'ARNAQUE', produitNom: 'iPhone 12 reconditionné « grade A »', prixPaye: 1450,
    dateAchat: '2026-11-20', modePaiement: 'VIREMENT', vendeurContacte: true,
    reponseVendeur: 'Aucune réponse aux appels. Un seul accusé de lecture sur Instagram.',
    note: 1,
    description: 'Téléphone reçu avec batterie à 68 % d\'usure et écran déjà remplacé (non mentionné). Le vendeur ne répond plus depuis le virement.',
    nombreConfirmations: 11, nombreCommentaires: 3, createdAt: '2026-12-01T09:00:00Z',
  }),
  complaint({
    id: 'c-8', type: 'PRODUIT', vendorId: 'vend-3', vendorNom: 'MegaStoreTN (démo)',
    categorieProduit: 'RETARD_LIVRAISON', produitNom: 'Four électrique 45 L', prixPaye: 329,
    dateAchat: '2026-12-14', modePaiement: 'E_DINAR', vendeurContacte: false,
    note: 3,
    description: 'Livraison annoncée en 48 h, reçue après 9 jours sans aucun message d\'excuse. Le produit fonctionne, d\'où la note de 3.',
    nombreConfirmations: 2, nombreCommentaires: 0, createdAt: '2026-12-20T08:00:00Z',
  }),
  complaint({
    id: 'c-9', type: 'RESTAURANT', restaurantId: 'resto-3', restaurantNom: 'Café des Oliviers',
    categorieResto: 'PERSONNEL_IMPOLI', note: 2, dateVisite: '2026-12-21', montant: 24,
    description: 'Le serveur a haussé le ton devant toute la terrasse parce que nous demandions un verre d\'eau supplémentaire. Ambiance gâchée.',
    statut: 'EN_ATTENTE', createdAt: '2026-12-22T19:00:00Z',
  }),
  complaint({
    id: 'c-10', type: 'PRODUIT', vendorId: 'vend-5', vendorNom: 'Parfums du Sud (démo)',
    categorieProduit: 'PRODUIT_CONTREFAIT', produitNom: 'Parfum « luxe » 100 ml', prixPaye: 120,
    dateAchat: '2026-12-17', modePaiement: 'COD', vendeurContacte: true,
    reponseVendeur: 'Le vendeur prétend qu\'il s\'agit d\'une « version outlet » et refuse tout remboursement.',
    note: 1,
    description: 'Flacon sans numéro de lot, odeur qui tient 10 minutes. Tout indique une contrefaçon vendue comme produit original sur WhatsApp.',
    statut: 'EN_ATTENTE', createdAt: '2026-12-23T13:00:00Z',
  }),
];

export const DEMO_COMMENTS: Record<string, { id: string; userId: string; texte: string; createdAt: string }[]> = {
  'c-1': [
    { id: 'cm-1', userId: 'user-4', texte: 'Même expérience le mois dernier, hygiène catastrophique aux toilettes.', createdAt: '2026-12-10T11:00:00Z' },
    { id: 'cm-2', userId: 'client-demo', texte: 'Merci pour les photos, ça aide vraiment à se faire une idée.', createdAt: '2026-12-10T14:00:00Z' },
    { id: 'cm-3', userId: 'vendeur-demo', texte: 'Nous prenons ce retour très au sérieux et avons lancé un grand nettoyage.', createdAt: '2026-12-11T09:00:00Z' },
  ],
  'c-5': [
    { id: 'cm-4', userId: 'user-4', texte: 'Victime de la même boutique, commande jamais livrée non plus.', createdAt: '2026-12-12T10:00:00Z' },
    { id: 'cm-5', userId: 'client-demo', texte: 'Porte plainte à la police ou signale la page, ce sont des arnaqueurs.', createdAt: '2026-12-12T16:00:00Z' },
  ],
};

export const DEMO_OFFICIALS: Record<string, { id: string; message: string; createdAt: string }[]> = {
  'c-1': [
    {
      id: 'off-1',
      message: 'Bonjour, merci pour ce retour. Nous avons fermé l\'établissement 48 h pour un nettoyage complet et formé le personnel. Nous espérons vous revoir dans de meilleures conditions. — Le Palmier d\'Or',
      createdAt: '2026-12-12T09:00:00Z',
    },
  ],
  'c-4': [
    {
      id: 'off-2',
      message: 'Nous nous excusons pour ce poisson qui n\'aurait jamais dû être servi. Le lot a été retiré et le chef a été alerté. Votre repas vous a été offert. — Saveurs du Lac',
      createdAt: '2026-12-05T10:00:00Z',
    },
  ],
};

export const DEMO_CONFIRMATIONS: Record<string, string[]> = {
  'c-1': ['user-4', 'client-demo'],
  'c-5': ['user-4'],
};

export const DEMO_ABUSES: AbuseReport[] = [
  {
    id: 'ab-1', complaintId: 'c-3', traite: false, auteurEmail: 'yassine.h@demo.tn',
    raison: 'Je conteste cette réclamation, j\'étais serveur ce jour-là et les prix affichés étaient corrects.',
    createdAt: '2026-12-20T10:00:00Z',
  },
];

export const DEMO_FAVORITES: Favorite[] = [
  { id: 'fav-1', type: 'RESTAURANT', targetId: 'resto-2', createdAt: '2026-12-01T10:00:00Z' },
  { id: 'fav-2', type: 'VENDOR', targetId: 'vend-3', createdAt: '2026-12-02T10:00:00Z' },
];

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  { id: 'notif-1', type: 'REPONSE_OFFICIELLE', message: 'Réponse officielle reçue pour ta réclamation.', complaintId: 'c-2', lue: false, createdAt: '2026-12-18T09:00:00Z' },
  { id: 'notif-2', type: 'NOUVEAU_COMMENTAIRE', message: 'Nouveau commentaire sur ta réclamation.', complaintId: 'c-6', lue: false, createdAt: '2026-12-19T11:00:00Z' },
  { id: 'notif-3', type: 'CONFIRMATION_RECUE', message: 'Quelqu\'un a confirmé ta réclamation (moi aussi).', complaintId: 'c-2', lue: true, createdAt: '2026-12-17T08:00:00Z' },
];

export const DEMO_CATEGORIES: ComplaintCategory[] = [
  ...RESTAURANT_CATEGORIES.map((c, i) => ({
    id: `cat-r-${i + 1}`, type: 'RESTAURANT', nom: c.value, libelle: c.label, icone: c.icon, couleur: c.color, ordre: i + 1,
  })),
  ...PRODUCT_CATEGORIES.map((c, i) => ({
    id: `cat-p-${i + 1}`, type: 'PRODUIT', nom: c.value, libelle: c.label, icone: c.icon, couleur: c.color, ordre: i + 1,
  })),
];

export const DEMO_PAYMENT_LABELS = PAYMENT_METHODS;

/** État mutable de la démo (session navigateur uniquement). */
export const DEMO_DB = {
  users: [...DEMO_USERS],
  restaurants: [...DEMO_RESTAURANTS],
  vendors: [...DEMO_VENDORS],
  complaints: [...DEMO_COMPLAINTS],
  comments: DEMO_COMMENTS as typeof DEMO_COMMENTS,
  officials: DEMO_OFFICIALS as typeof DEMO_OFFICIALS,
  confirmations: DEMO_CONFIRMATIONS as Record<string, string[]>,
  abuses: [...DEMO_ABUSES],
  favorites: [...DEMO_FAVORITES],
  notifications: [...DEMO_NOTIFICATIONS],
  categories: [...DEMO_CATEGORIES],
  currentUserId: null as string | null,
  seq: 100,
};

export function demoUserById(id: string): User | undefined {
  return DEMO_DB.users.find((u) => u.id === id);
}

export function demoCurrentUser(): User | null {
  return DEMO_DB.currentUserId ? demoUserById(DEMO_DB.currentUserId) ?? null : null;
}
