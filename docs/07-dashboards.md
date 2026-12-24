# TunisiaClaim — Étape 7 : Dashboards admin + vendeur, stats, exports, e-mail

> État : **généré ; frontend compilé (build OK), backend non compilé** (pas de Java/Maven local).
> Première compilation backend réelle : Étape 9 (Docker) — risques listés en §4.

## 1. Backend ajouté

- **Stats publiques** `GET /api/v1/public/stats` : utilisateurs, restaurants, vendeurs,
  réclamations publiées/en attente/résolues/rejetées. Branché sur l'accueil front (cartes stats).
- **Admin** (`/api/v1/admin/**`, rôle ADMIN) :
  - `GET /dashboard/overview` : compteurs + répartition par catégorie (restaurant+produit)
    + tendance 30 jours (`date_trunc` PostgreSQL → `TimelinePoints`)
  - `GET /abuse-reports` + `PATCH /abuse-reports/{id}/handle`
  - `GET /users` + `PATCH /users/{id}/ban` (auto-bannissement interdit, révocation des refresh tokens)
  - `GET /categories` + `PATCH /categories/{id}` (libellé/icône/couleur — entité `Category` créée ici)
  - `GET /exports/complaints.csv` (BOM UTF-8 pour Excel, échappement CSV)
- **Vendeur** (`/api/v1/vendor-dashboard`, VENDEUR/ADMIN) :
  - `GET /overview` : compteurs reçus par statut, fiches possédées (restaurants + vendeurs), tendance 30 j
  - `GET /complaints` : réclamations reçues (par `restaurant.owner`/`vendor.owner`) mappées via `ComplaintService.getById`
- **E-mail** : `EmailService` async best-effort (échec SMTP jamais bloquant), appelé par
  `NotificationService.notify` ; expéditeur `MAIL_FROM`, lien front `FRONTEND_URL` (nouveau dans `application.yml`).
  En dev docker : MailHog sur `localhost:1025`.
- `UserResponse` enrichi du champ `banni` (écran admin + modèle TS aligné).

## 2. Frontend ajouté (chart.js 4.4.1 + ng2-charts 6.0.1 installés)

- **Dashboard admin** (`/admin`, onglets) : 8 cartes de stats ; charts ligne (30 j),
  doughnut (statuts), barres (catégories) ; signalements (traitement 1 clic) ;
  utilisateurs (bannir/débannir, garde-fou auto) ; catégories (édition libellé/icône/couleur) ;
  export CSV téléchargé en blob.
- **Espace pro vendeur** (`/vendor-dashboard`) : 4 cartes (reçues/en attente/publiées/résolues),
  mes restaurants/boutiques avec notes, chart ligne 30 j, grille des réclamations reçues
  (réponse officielle depuis la page détail).
- **Nav** : « Espace pro » (VENDEUR), « Administration » (ADMIN). Accueil : stats via `/public/stats`.

## 3. Vérification

- Frontend : `npm run build` ✅ EXIT=0 (après retrait de `MatSnackBar` des imports du dashboard admin).
  Warning bundle initial 686 Ko > 500 Ko (warning seulement) — optimisation Étape 8.
- Backend : relecture statique uniquement (JPQL `date_trunc`, DTO records, mapping `banni`).

## 4. Risques backend résiduels (premier build Docker)

1. JPQL `function('date_trunc','day',c.createdAt)` + `group by day` — syntaxe Hibernate/PostgreSQL
   standard mais non exécutée ici ; repli possible : agréger côté Java sur les dates.
2. `VendorDashboardController.received` appelle `ComplaintService.getById` par élément
   (N+1 assumé MVP, la visibilité propriétaire couvre les `EN_ATTENTE` reçues).
3. `EmailService` : le bean `JavaMailSender` Spring Mail existe dès que `spring.mail.host`
   est défini (défaut `localhost` dans `application.yml`) ; les envois échouent en silence
   (log warn) sans SMTP — comportement voulu en dev sans MailHog.
4. MapStruct : nouveau champ `UserResponse.banni` ↔ `User.isBanni()` — mapping par nom attendu.
