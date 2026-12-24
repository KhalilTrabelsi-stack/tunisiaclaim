# TunisiaClaim — Mode démo intégré (prévisualisation sans backend)

> But : montrer **toutes les fonctionnalités** sur une machine sans Java/Docker,
> avec un jeu de données tunisiennes **100 % fictif**, servi localement par le frontend.
> Aucune donnée réelle, aucun appel réseau backend quand il est actif.

## 1. Mécanisme

- `core/services/demo-mode.service.ts` : signal `enabled`, défaut = `environments.demoFallback`
  (mis à `true` dans ce build de prévisualisation, dev **et** prod), préférence persistée
  `localStorage.tc_demo_mode` (`1`/`0`), bouton « Démo » dans l'en-tête (recharge la page au basculement).
- `core/demo/demo-api.interceptor.ts` : quand actif, **intercepte toutes les requêtes `/api/v1/*`**
  (après l'interceptor JWT) et répond depuis `core/demo/demo-data.ts` (état mutable en mémoire,
  session navigateur uniquement) : listes filtrées/paginées, fiches, tops, stats, dashboards,
  exports CSV (blob), auth, dépôt multipart (photos via `URL.createObjectURL`), commentaires,
  confirmations, réponses officielles, favoris, modération, ban, catégories, badge Vérifié…
- Côté SSR, l'interceptor répond aussi pendant le prerender/rendu serveur (données déterministes),
  puis le client rejoue les mêmes données (hydration cohérente).
- Un bandeau ambre « MODE DÉMO — données 100 % fictives » est affiché dans l'en-tête quand il est actif.

## 2. Données fictives

- 6 restaurants (Sfax, Ariana, Sousse, Tunis, Nabeul, Monastir), 5 vendeurs
  (Facebook, Instagram, site web, TikTok, WhatsApp), 10 réclamations
  (8 publiées/résolue, 2 en attente pour la modération), commentaires et réponses officielles,
  signalement en attente, 5 utilisateurs (dont 1 banni), catégories alignées sur les constantes.
- Comptes démo (mot de passe libre en mode démo) :
  - `client@demo.tn` — CLIENT, auteur de 2 réclamations, favoris + notifications pré-remplis
  - `vendeur@demo.tn` — VENDEUR, propriétaire de 2 restaurants + 2 boutiques (espace pro garnie)
  - `admin@demo.tn` — ADMIN (dashboard + modération de la file d'attente)
  - tout autre e-mail → CLIENT générique ; l'inscription démo crée un nouvel utilisateur.

## 3. Améliorations CSS associées (même passage)

- `.tc-card` : transition + élévation au survol ; images de cartes restaurant avec zoom au survol.
- Hero : motif de points rouge translucide sur beige (`.hero-pattern`, variante sombre).
- Finition globale : sélection rouge, scrollbar fine rouge translucide, `focus-visible` rouge,
  `color-scheme` clair/sombre, transitions de thème, intertitres resserrés.
- En-tête : bouton « Démo » (icône `science`) + bandeau mode démo.

## 4. Désactivation / production réelle

- Bouton « Démo » de l'en-tête (persiste `tc_demo_mode=0`), ou rebuild avec
  `demoFallback: false` dans `frontend/src/environments/environment.prod.ts`.
- Avec le backend Docker déployé : mettre `demoFallback: false` avant le build de production
  (le mode démo ne doit jamais être actif par défaut face à de vraies données).
