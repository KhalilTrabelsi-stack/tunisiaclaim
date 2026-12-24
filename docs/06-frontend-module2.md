# TunisiaClaim — Étape 6 : Frontend Angular (Module 2)

> État : **généré et compilé (build OK)**, en attente de validation.
> `npm run build` ✅ EXIT=0 (après correction `plateformeLabel` en méthodes de composants).
> Non testé contre le backend (Spring Boot non démarré faute de Java/Docker local).

## 1. Ce qui est livré

- **Service** `core/services/vendor.service.ts` : search (plateforme/ville/note/q), détail,
  top-reliable/top-worst, create/update, demande de badge Vérifié.
- **Carte vendeur** `shared/vendor-card.component.ts` : initiale, nom + icône `verified`,
  plateforme libellée, ville, note étoiles, nombre de réclamations, mention « Badge Vérifié ».
- **Pages** (placeholder supprimé) :
  - `vendor-list` : filtres plateforme/ville/note/recherche, pagination, bouton « Ajouter ma boutique (pro) »
  - `vendor-detail` : fiche complète (URL externe, badge, note, réclamations du vendeur),
    suivi vendeur, bouton dépôt produit pré-rempli, demande de badge Vérifié (VENDEUR)
  - `vendor-form` (route `vendors/new`, guard VENDEUR/ADMIN) : création de fiche boutique
- **Dépôt double-mode** (`complaint-create` réécrit) :
  - `?type=PRODUIT&vendorId=…` → champs produit : catégorie (10), nom du produit, prix payé,
    date d'achat, mode de paiement (COD/Flousi/D17/E-Dinar/Virement/Espèces),
    vendeur contacté oui/non + réponse obtenue obligatoire si « oui » (contrôle front + back)
  - `?restaurantId=…` (défaut) → comportement Module 1 inchangé (restaurant, date de visite, montant)
  - Photos ≤ 5 partagées entre les deux modes (prévisualisations, validation type/taille)
  - `ComplaintService.createProduct()` bascule sur `POST /complaints/product` (Étape 5)
- **Liste réclamations** : type tous/restaurant/produit ; filtres produit conditionnels
  (catégorie produit + mode de paiement) quand type = PRODUIT.
- **Détail réclamation** : affiche date d'achat, mode de paiement, vendeur contacté (produit).
- **Classements** : ajout des sections « Vendeurs les plus fiables » et « Vendeurs les plus réclamés ».
- **Recherche universelle** : 3e source vendeurs (nom/URL) entre restaurants et réclamations,
  placeholder « Étape 6 » retiré.
- **Compte** : le lien « Vendeur suivi » pointe désormais vers la fiche du vendeur.

## 2. Routes ajoutées/changées

```
vendors            → VendorListComponent
vendors/new        → VendorFormComponent   (guard VENDEUR/ADMIN, avant :id)
vendors/:id        → VendorDetailComponent
complaints/new?type=PRODUIT&vendorId=…    → ComplaintCreateComponent (mode produit)
```

## 3. Vérification

- `npm run build` ✅ EXIT=0 — chunks lazy vendeurs générés (vendor-list/detail/form).
- Warning persistant : bundle initial 681 Ko > budget warning 500 Ko (Étape 8 optimisation).

## 4. Hors périmètre Étape 6

Dashboards admin/vendeur complets + stats/charts/exports + e-mail + stats publiques globales (Étape 7) ·
traductions complètes AR/FR/EN, RTL vérifié, SSR/SEO/sitemap/robots (Étape 8) ·
Docker/CI/déploiement, README final (Étape 9).
