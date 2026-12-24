# TunisiaClaim — Étape 5 : Backend Spring Boot (Module 2)

> État : **généré, en attente de validation** — non compilé sur cette machine (ni Java ni Maven).
> Relecture statique effectuée ; compilation réelle au premier build Docker (Étape 9).

## 1. Ce qui est livré

- **Vendeurs en ligne** (`tn.tunisiaclaim.vendor`) :
  - `CreateVendorRequest` / `VendorResponse` / `VendorMapper` (MapStruct)
  - `VendorService` : recherche publique filtrée (plateforme, ville, note min, nom/URL/ville),
    CRUD avec contrôle propriétaire/admin, `requestVerification` (vendeur → `verificationDemandee`),
    `setVerified` (admin), classements `top-reliable` / `top-worst` (JPQL explicites)
  - `VendorController` (`/api/v1/vendors`) + `AdminVendorController` (`PATCH /admin/vendors/{id}/verify`)
  - `VendorRepository.search` étendu (`minNote`), méthodes `findTopReliable/findTopWorst`
- **Dépôt réclamation produit** :
  - `CreateProductComplaintRequest` (catégorie produit, nom produit, prix payé, date d'achat,
    mode de paiement COD/FLOUCI/D17/E-DINAR/VIREMENT/ESPECES, vendeur contacté + réponse)
  - `ComplaintService.createProductComplaint` : mêmes garde-fous que le restaurant
    (rate-limit 5/h, ≤ 5 photos MinIO, date non future, `EN_ATTENTE` → modération) ;
    règle métier : si `vendeurContacte = true`, `reponseVendeur` est obligatoire ;
    refactor `persistPhotos(...)` partagé restaurant/produit (compensation MinIO incluse)
  - `POST /api/v1/complaints/product` (multipart `complaint` + `files`)
- **Réutilisation automatique** (déjà en place Étape 3) : recherche publique par
  `categorieProduit`/`modePaiement`/`vendorId`, réponse officielle du vendeur propriétaire,
  confirmation/commentaire/signalement, recalcul note moyenne + compteur vendeur à la modération,
  favoris vendeur (`POST /users/me/favorites/vendors/{id}`), notifications.
  Message de modération générique (« réclamation produit/restaurant ») corrigé au passage.
- **Sécurité** : `PUT/DELETE /vendors` alignés sur les restaurants (VENDEUR propriétaire / ADMIN).
- **Seed** : +3 vendeurs fictifs de démo (Facebook/Instagram/site web) en profil `seed`.
- **Test** : `VendorMapperTest` (défauts sûrs : non vérifié, owner null, mapping réponse).

## 2. Endpoints ajoutés

| Méthode & chemin | Accès |
|---|---|
| `GET /vendors?plateforme=&ville=&minNote=&q=` · `GET /vendors/{id}` | public |
| `GET /vendors/top-reliable` · `GET /vendors/top-worst` | public |
| `POST /vendors` · `PUT /vendors/{id}` | VENDEUR (propriétaire) / ADMIN |
| `DELETE /vendors/{id}` | ADMIN |
| `POST /vendors/{id}/verification-request` | VENDEUR propriétaire → `verificationDemandee=true` |
| `PATCH /admin/vendors/{id}/verify` `{verifie}` | ADMIN |
| `POST /complaints/product` (multipart) | connecté |

## 3. Cohérence avec le frontend Étape 4

`ComplaintService.createProduct()` (front) pointe actuellement sur `POST /complaints` ;
à l'Étape 6 il basculera sur `POST /complaints/product` (contrat déjà prêt côté back).
Les modèles TS `PRODUCT_CATEGORIES`, `PAYMENT_METHODS`, `VENDOR_PLATEFORMES` existent déjà.

## 4. Hors périmètre Étape 5 (étapes suivantes)

Frontend vendeurs + dépôt produit + classements vendeurs (Étape 6) ·
dashboard admin/vendeur complet, stats, exports, e-mail (Étape 7) ·
`GET /public/stats` + recherche universelle unifiée (Étape 6/7).
