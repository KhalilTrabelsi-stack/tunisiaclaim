import { isPlatformBrowser } from '@angular/common';
import {
  HttpErrorResponse, HttpInterceptorFn, HttpResponse,
} from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { Observable, from, of, switchMap, throwError } from 'rxjs';
import { Complaint, OnlineVendor, Restaurant, User } from '../models/models';
import { DemoModeService } from '../services/demo-mode.service';
import { DEMO_DB, demoCurrentUser, demoUserById } from './demo-data';

/**
 * Interceptor démo : sert un jeu de données fictif en mémoire (aucun réseau)
 * quand le mode démo est actif. En production réelle (demoFallback=false et
 * préférence utilisateur à 0), tout passe au backend normalement.
 */

type AnyRecord = Record<string, any>;

function ok(body: unknown, url: string, status = 200): Observable<HttpResponse<unknown>> {
  return of(new HttpResponse({ body: body as never, status, url }));
}

function fail(status: number, message: string, url: string): Observable<never> {
  return throwError(() => new HttpErrorResponse({
    status, url, error: { status, message },
  }));
}

function paginate<T>(list: T[], params: URLSearchParams): Record<string, unknown> {
  const page = Number(params.get('page') ?? 0) || 0;
  const size = Number(params.get('size') ?? 20) || 20;
  const total = list.length;
  return {
    content: list.slice(page * size, page * size + size),
    totalElements: total,
    totalPages: Math.max(1, Math.ceil(total / size)),
    number: page,
    size,
  };
}

function includesCi(value: string | undefined | null, q: string | null): boolean {
  if (!q) return true;
  return (value ?? '').toLowerCase().includes(q.toLowerCase());
}

function currentUser(isBrowser: boolean): User | null {
  const fromDb = demoCurrentUser();
  if (fromDb) return fromDb;
  if (!isBrowser) return null;
  const saved = localStorage.getItem('tc_demo_user');
  return saved ? demoUserById(saved) ?? null : null;
}

function setCurrentUser(user: User, isBrowser: boolean): void {
  DEMO_DB.currentUserId = user.id;
  if (isBrowser) localStorage.setItem('tc_demo_user', user.id);
}

function toComplaintResponse(c: Complaint, meId: string | null): Complaint {
  return {
    ...c,
    confirmeParMoi: !!meId && (DEMO_DB.confirmations[c.id] ?? []).includes(meId),
    nombreCommentaires: (DEMO_DB.comments[c.id] ?? []).length || c.nombreCommentaires,
  };
}

function authorOf(userId: string): { prenom: string; nom: string } {
  const u = demoUserById(userId);
  return { prenom: u?.prenom ?? 'Utilisateur', nom: u?.nom ?? ' démo' };
}

function targetOwnerId(c: Complaint): string | null {
  if (c.restaurantId) return DEMO_DB.restaurants.find((r) => r.id === c.restaurantId)?.ownerId ?? null;
  return DEMO_DB.vendors.find((v) => v.id === c.vendorId)?.ownerId ?? null;
}

function timeline(complaints: Complaint[]): { jour: string; nombre: number }[] {
  const byDay = new Map<string, number>();
  complaints.forEach((c) => {
    const day = c.createdAt.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  });
  return [...byDay.entries()].sort().map(([jour, nombre]) => ({ jour, nombre }));
}

export const demoApiInterceptor: HttpInterceptorFn = (req, next) => {
  const demo = inject(DemoModeService);
  if (!demo.enabled()) return next(req);
  if (!req.url.includes('/api/v1')) return next(req);

  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const urlWithParams = req.urlWithParams;
  const pathPart = urlWithParams.slice(urlWithParams.indexOf('/api/v1'));
  const [path, queryString] = pathPart.split('?');
  const params = new URLSearchParams(queryString ?? '');
  const seg = path.split('/').filter(Boolean); // ['api','v1', ...]
  const rest = seg.slice(2);
  const method = req.method;
  const body = (req.body ?? {}) as AnyRecord;
  const me = currentUser(isBrowser);
  const meId = me?.id ?? null;

  const pageOf = <T,>(list: T[]) => paginate(list, params);

  // ------------------------------------------------------------- auth
  if (rest[0] === 'auth') {
    if (method === 'POST' && rest[1] === 'login') {
      const email = String(body['email'] ?? '').toLowerCase();
      let user = DEMO_DB.users.find((u) => u.email === email);
      if (!user) {
        const prenom = (email.split('@')[0] || 'Utilisateur').replace(/[._-]+/g, ' ');
        user = {
          id: `demo-${email || 'user'}`, email: email || 'client@demo.tn',
          nom: 'Démo', prenom: prenom.charAt(0).toUpperCase() + prenom.slice(1),
          ville: 'Tunis', role: 'CLIENT', createdAt: new Date().toISOString(),
        };
        DEMO_DB.users.push(user);
      }
      setCurrentUser(user, isBrowser);
      return ok({ accessToken: `demo-token-${user.id}`, user }, req.url);
    }
    if (method === 'POST' && rest[1] === 'register') {
      const user: User = {
        id: `demo-user-${++DEMO_DB.seq}`, email: String(body['email'] ?? ''),
        nom: String(body['nom'] ?? ''), prenom: String(body['prenom'] ?? ''),
        ville: (body['ville'] as string) || undefined,
        role: body['role'] === 'VENDEUR' ? 'VENDEUR' : 'CLIENT',
        createdAt: new Date().toISOString(),
      };
      DEMO_DB.users.push(user);
      setCurrentUser(user, isBrowser);
      return ok({ accessToken: `demo-token-${user.id}`, user }, req.url, 201);
    }
    if (method === 'POST' && rest[1] === 'refresh') {
      return me ? ok({ accessToken: `demo-token-${me.id}`, user: me }, req.url)
        : fail(401, 'Session démo expirée', req.url);
    }
    if (method === 'POST' && rest[1] === 'logout') {
      DEMO_DB.currentUserId = null;
      if (isBrowser) localStorage.removeItem('tc_demo_user');
      return ok(null, req.url, 204);
    }
    if (method === 'GET' && rest[1] === 'me') {
      return me ? ok(me, req.url) : fail(401, 'Non connecté (démo)', req.url);
    }
  }

  // ------------------------------------------------------------- stats publiques
  if (rest[0] === 'public' && rest[1] === 'stats') {
    const by = (s: string) => DEMO_DB.complaints.filter((c) => c.statut === s).length;
    return ok({
      totalUtilisateurs: 1280 + DEMO_DB.users.length,
      totalRestaurants: DEMO_DB.restaurants.length,
      totalVendeurs: DEMO_DB.vendors.length,
      reclamationsPubliees: by('PUBLIEE') + by('RESOLUE'),
      reclamationsEnAttente: by('EN_ATTENTE'),
      reclamationsResolues: by('RESOLUE'),
      reclamationsRejetees: by('REJETEE'),
    }, req.url);
  }

  // ------------------------------------------------------------- restaurants
  if (rest[0] === 'restaurants') {
    if (method === 'GET' && rest.length === 1) {
      const q = params.get('q'); const ville = params.get('ville'); const cuisine = params.get('cuisine');
      const minNote = params.get('minNote') ? Number(params.get('minNote')) : null;
      const list = DEMO_DB.restaurants.filter((r) =>
        includesCi(r.nom, q) && includesCi(r.ville, ville) && includesCi(r.cuisineType, cuisine)
        && (minNote == null || r.noteMoyenne >= minNote));
      return ok(pageOf(list), req.url);
    }
    if (method === 'GET' && rest[1] === 'top-best') {
      return ok([...DEMO_DB.restaurants].sort((a, b) => b.noteMoyenne - a.noteMoyenne).slice(0, 10), req.url);
    }
    if (method === 'GET' && rest[1] === 'top-worst') {
      return ok([...DEMO_DB.restaurants].sort((a, b) => b.nombreReclamations - a.nombreReclamations || a.noteMoyenne - b.noteMoyenne).slice(0, 10), req.url);
    }
    if (method === 'GET' && rest[1]) {
      const r = DEMO_DB.restaurants.find((x) => x.id === rest[1]);
      return r ? ok(r, req.url) : fail(404, 'Restaurant introuvable', req.url);
    }
    if (method === 'POST' && rest.length === 1) {
      const r = {
        id: `resto-${++DEMO_DB.seq}`, noteMoyenne: 0, nombreReclamations: 0,
        ownerId: meId ?? undefined, createdAt: new Date().toISOString(), ...body,
      } as unknown as Restaurant;
      DEMO_DB.restaurants.unshift(r);
      return ok(r, req.url, 201);
    }
    if (method === 'PUT' && rest[1]) {
      const i = DEMO_DB.restaurants.findIndex((x) => x.id === rest[1]);
      if (i < 0) return fail(404, 'Restaurant introuvable', req.url);
      DEMO_DB.restaurants[i] = { ...DEMO_DB.restaurants[i], ...body };
      return ok(DEMO_DB.restaurants[i], req.url);
    }
    if (method === 'DELETE' && rest[1]) {
      DEMO_DB.restaurants = DEMO_DB.restaurants.filter((x) => x.id !== rest[1]);
      return ok(null, req.url, 204);
    }
  }

  // ------------------------------------------------------------- vendeurs
  if (rest[0] === 'vendors') {
    if (method === 'GET' && rest.length === 1) {
      const q = params.get('q'); const ville = params.get('ville'); const plateforme = params.get('plateforme');
      const minNote = params.get('minNote') ? Number(params.get('minNote')) : null;
      const list = DEMO_DB.vendors.filter((v) =>
        (includesCi(v.nom, q) || includesCi(v.url, q))
        && includesCi(v.ville, ville)
        && (!plateforme || v.plateforme === plateforme)
        && (minNote == null || v.noteMoyenne >= minNote));
      return ok(pageOf(list), req.url);
    }
    if (method === 'GET' && rest[1] === 'top-reliable') {
      return ok([...DEMO_DB.vendors].sort((a, b) => b.noteMoyenne - a.noteMoyenne || a.nombreReclamations - b.nombreReclamations).slice(0, 10), req.url);
    }
    if (method === 'GET' && rest[1] === 'top-worst') {
      return ok([...DEMO_DB.vendors].sort((a, b) => b.nombreReclamations - a.nombreReclamations || a.noteMoyenne - b.noteMoyenne).slice(0, 10), req.url);
    }
    if (method === 'POST' && rest[1] === 'verification-request') return fail(404, 'Vendeur introuvable', req.url);
    if (method === 'GET' && rest[1]) {
      const v = DEMO_DB.vendors.find((x) => x.id === rest[1]);
      return v ? ok(v, req.url) : fail(404, 'Vendeur introuvable', req.url);
    }
    if (method === 'POST' && rest.length === 1) {
      const v = {
        id: `vend-${++DEMO_DB.seq}`, noteMoyonne: 0, nombreReclamations: 0,
        verifie: false, verificationDemandee: false,
        ownerId: meId ?? undefined, createdAt: new Date().toISOString(), ...body,
      } as unknown as OnlineVendor;
      DEMO_DB.vendors.unshift(v);
      return ok(v, req.url, 201);
    }
    if (method === 'POST' && rest[2] === 'verification-request') {
      const v = DEMO_DB.vendors.find((x) => x.id === rest[1]);
      if (!v) return fail(404, 'Vendeur introuvable', req.url);
      v.verificationDemandee = true;
      return ok(v, req.url);
    }
    if (method === 'PUT' && rest[1]) {
      const i = DEMO_DB.vendors.findIndex((x) => x.id === rest[1]);
      if (i < 0) return fail(404, 'Vendeur introuvable', req.url);
      DEMO_DB.vendors[i] = { ...DEMO_DB.vendors[i], ...body };
      return ok(DEMO_DB.vendors[i], req.url);
    }
    if (method === 'DELETE' && rest[1]) {
      DEMO_DB.vendors = DEMO_DB.vendors.filter((x) => x.id !== rest[1]);
      return ok(null, req.url, 204);
    }
  }

  // ------------------------------------------------------------- réclamations
  if (rest[0] === 'complaints') {
    const isProductCreate = method === 'POST' && rest[1] === 'product';
    if (method === 'POST' && (rest.length === 1 || isProductCreate)) {
      if (!me) return fail(401, 'Connecte-toi pour déposer (démo)', req.url);
      const form = req.body as FormData | null;
      const blob = form?.get?.('complaint') as Blob | null;
      const parse = (text: string) => {
        let payload: AnyRecord = {};
        try { payload = JSON.parse(text || '{}'); } catch { payload = {}; }
        const kind = isProductCreate ? 'PRODUIT' : 'RESTAURANT';
        const files = form?.getAll?.('files') ?? [];
        const photoUrls = isBrowser
          ? files.filter((f): f is File => f instanceof File).map((f) => URL.createObjectURL(f))
          : [];
        const now = new Date().toISOString();
        const c: Complaint = {
          id: `c-demo-${++DEMO_DB.seq}`, userId: me.id,
          auteurNom: me.nom, auteurPrenom: me.prenom, type: kind,
          restaurantId: payload['restaurantId'], vendorId: payload['vendorId'],
          restaurantNom: payload['restaurantId']
            ? DEMO_DB.restaurants.find((r) => r.id === payload['restaurantId'])?.nom : undefined,
          vendorNom: payload['vendorId']
            ? DEMO_DB.vendors.find((v) => v.id === payload['vendorId'])?.nom : undefined,
          note: Number(payload['note'] ?? 3), description: String(payload['description'] ?? ''),
          categorieResto: payload['categorieResto'], categorieProduit: payload['categorieProduit'],
          dateVisite: payload['dateVisite'], montant: payload['montant'] != null ? Number(payload['montant']) : undefined,
          produitNom: payload['produitNom'], prixPaye: payload['prixPaye'] != null ? Number(payload['prixPaye']) : undefined,
          dateAchat: payload['dateAchat'], modePaiement: payload['modePaiement'],
          vendeurContacte: payload['vendeurContacte'], reponseVendeur: payload['reponseVendeur'],
          statut: 'EN_ATTENTE', photoUrls,
          nombreConfirmations: 0, nombreCommentaires: 0, confirmeParMoi: false,
          createdAt: now, updatedAt: now,
        };
        DEMO_DB.complaints.unshift(c);
        return ok(toComplaintResponse(c, meId), req.url, 201);
      };
      if (blob && typeof blob.text === 'function') {
        return from(blob.text()).pipe(switchMap((text) => parse(text)));
      }
      return parse(JSON.stringify(body));
    }

    if (method === 'GET' && rest.length === 1) {
      const q = params.get('q');
      let list = DEMO_DB.complaints.filter((c) => c.statut === 'PUBLIEE' || c.statut === 'RESOLUE');
      const type = params.get('type'); const rid = params.get('restaurantId'); const vid = params.get('vendorId');
      const cr = params.get('categorieResto'); const cp = params.get('categorieProduit'); const mp = params.get('modePaiement');
      if (type) list = list.filter((c) => c.type === type);
      if (rid) list = list.filter((c) => c.restaurantId === rid);
      if (vid) list = list.filter((c) => c.vendorId === vid);
      if (cr) list = list.filter((c) => c.categorieResto === cr);
      if (cp) list = list.filter((c) => c.categorieProduit === cp);
      if (mp) list = list.filter((c) => c.modePaiement === mp);
      if (q) list = list.filter((c) => includesCi(c.description, q) || includesCi(c.produitNom, q) || includesCi(c.restaurantNom, q) || includesCi(c.vendorNom, q));
      return ok(pageOf(list.map((c) => toComplaintResponse(c, meId))), req.url);
    }

    const complaint = rest[1] ? DEMO_DB.complaints.find((c) => c.id === rest[1]) : undefined;
    if (rest[1] && !complaint && !['comments', 'confirmations'].includes(rest[2] ?? '')) {
      return fail(404, 'Réclamation introuvable', req.url);
    }

    if (method === 'GET' && rest.length === 2 && complaint) {
      return ok(toComplaintResponse(complaint, meId), req.url);
    }
    if (method === 'GET' && rest[2] === 'comments' && complaint) {
      const list = (DEMO_DB.comments[complaint.id] ?? []).map((cm) => ({
        ...cm, ...authorOf(cm.userId),
      })).map((cm) => ({
        id: cm.id, userId: cm.userId, auteurPrenom: cm.prenom, auteurNom: cm.nom,
        texte: cm.texte, createdAt: cm.createdAt,
      }));
      return ok(list, req.url);
    }
    if (method === 'POST' && rest[2] === 'comments' && complaint) {
      if (!me) return fail(401, 'Connecte-toi (démo)', req.url);
      const cm = {
        id: `cm-${++DEMO_DB.seq}`, userId: me.id,
        texte: String(body['texte'] ?? ''), createdAt: new Date().toISOString(),
      };
      (DEMO_DB.comments[complaint.id] ??= []).push(cm);
      complaint.nombreCommentaires = (DEMO_DB.comments[complaint.id]).length;
      return ok({ id: cm.id, userId: me.id, auteurPrenom: me.prenom, auteurNom: me.nom, texte: cm.texte, createdAt: cm.createdAt }, req.url, 201);
    }
    if (method === 'POST' && rest[2] === 'confirmations' && complaint) {
      if (!me) return fail(401, 'Connecte-toi (démo)', req.url);
      const arr = (DEMO_DB.confirmations[complaint.id] ??= []);
      const i = arr.indexOf(me.id);
      let confirme: boolean;
      if (i >= 0) { arr.splice(i, 1); complaint.nombreConfirmations = Math.max(0, complaint.nombreConfirmations - 1); confirme = false; }
      else { arr.push(me.id); complaint.nombreConfirmations++; confirme = true; }
      return ok({ confirme, nombreConfirmations: complaint.nombreConfirmations }, req.url);
    }
    if (method === 'POST' && rest[2] === 'report-abuse' && complaint) {
      DEMO_DB.abuses.unshift({
        id: `ab-${++DEMO_DB.seq}`, complaintId: complaint.id, traite: false,
        auteurEmail: me?.email ?? 'client@demo.tn', raison: String(body['raison'] ?? ''),
        createdAt: new Date().toISOString(),
      });
      return ok(null, req.url, 201);
    }
    if (method === 'GET' && rest[2] === 'official-responses' && complaint) {
      return ok(DEMO_DB.officials[complaint.id] ?? [], req.url);
    }
    if (method === 'POST' && rest[2] === 'official-responses' && complaint) {
      const o = {
        id: `off-${++DEMO_DB.seq}`, message: String(body['message'] ?? ''),
        createdAt: new Date().toISOString(),
      };
      (DEMO_DB.officials[complaint.id] ??= []).push(o);
      return ok(o, req.url, 201);
    }
    if (method === 'POST' && rest[2] === 'resolve-mine' && complaint) {
      complaint.statut = 'RESOLUE';
      return ok(toComplaintResponse(complaint, meId), req.url);
    }
    if (method === 'DELETE' && rest.length === 2 && complaint) {
      DEMO_DB.complaints = DEMO_DB.complaints.filter((c) => c.id !== complaint.id);
      return ok(null, req.url, 204);
    }
  }

  // ------------------------------------------------------------- compte utilisateur
  if (rest[0] === 'users' && rest[1] === 'me') {
    if (method === 'GET' && rest.length === 2) return me ? ok(me, req.url) : fail(401, 'Non connecté', req.url);
    if (method === 'PUT' && rest.length === 2 && me) {
      Object.assign(me, Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)));
      return ok(me, req.url);
    }
    if (method === 'GET' && rest[2] === 'complaints') {
      const mine = DEMO_DB.complaints.filter((c) => c.userId === (meId ?? 'client-demo'));
      return ok(pageOf(mine.map((c) => toComplaintResponse(c, meId))), req.url);
    }
    if (method === 'POST' && rest[2] === 'favorites' && (rest[3] === 'restaurants' || rest[3] === 'vendors')) {
      const type = rest[3] === 'restaurants' ? 'RESTAURANT' : 'VENDOR';
      const targetId = rest[4];
      const i = DEMO_DB.favorites.findIndex((f) => f.type === type && f.targetId === targetId);
      if (i >= 0) DEMO_DB.favorites.splice(i, 1);
      else DEMO_DB.favorites.unshift({ id: `fav-${++DEMO_DB.seq}`, type, targetId, createdAt: new Date().toISOString() });
      return ok(null, req.url, 201);
    }
    if (method === 'GET' && rest[2] === 'favorites') return ok(DEMO_DB.favorites, req.url);
    if (method === 'GET' && rest[2] === 'notifications') return ok(pageOf(DEMO_DB.notifications), req.url);
    if (method === 'GET' && rest[2] === 'unread-count') {
      return ok({ unread: DEMO_DB.notifications.filter((n) => !n.lue).length }, req.url);
    }
    if (method === 'POST' && rest[2] === 'notifications' && rest[3] === 'read-all') {
      DEMO_DB.notifications.forEach((n) => (n.lue = true));
      return ok(null, req.url, 204);
    }
  }

  // ------------------------------------------------------------- dashboards
  if (rest[0] === 'vendor-dashboard') {
    const ownedR = DEMO_DB.restaurants.filter((r) => r.ownerId === meId);
    const ownedV = DEMO_DB.vendors.filter((v) => v.ownerId === meId);
    const receivedList = DEMO_DB.complaints.filter((c) => targetOwnerId(c) === meId && meId);
    if (method === 'GET' && rest[1] === 'overview') {
      const by = (s: string) => receivedList.filter((c) => c.statut === s).length;
      return ok({
        totalRecues: receivedList.length,
        enAttente: by('EN_ATTENTE'), publiees: by('PUBLIEE'), resolues: by('RESOLUE'), rejetees: by('REJETEE'),
        restaurants: ownedR.map((r) => ({ id: r.id, nom: r.nom, type: 'RESTAURANT', noteMoyenne: r.noteMoyenne, nombreReclamations: r.nombreReclamations })),
        vendeurs: ownedV.map((v) => ({ id: v.id, nom: v.nom, type: 'VENDOR', noteMoyenne: v.noteMoyenne, nombreReclamations: v.nombreReclamations })),
        timeline30j: timeline(receivedList),
      }, req.url);
    }
    if (method === 'GET' && rest[1] === 'complaints') {
      return ok(pageOf(receivedList.map((c) => toComplaintResponse(c, meId))), req.url);
    }
  }

  if (rest[0] === 'admin') {
    if (method === 'GET' && rest[1] === 'complaints' && rest[2] === 'pending') {
      const pending = DEMO_DB.complaints.filter((c) => c.statut === 'EN_ATTENTE');
      return ok(pageOf(pending.map((c) => toComplaintResponse(c, meId))), req.url);
    }
    if (method === 'PATCH' && rest[1] === 'complaints' && rest[3] === 'moderate') {
      const c = DEMO_DB.complaints.find((x) => x.id === rest[2]);
      if (!c) return fail(404, 'Réclamation introuvable', req.url);
      c.statut = body['statut'];
      return ok(toComplaintResponse(c, meId), req.url);
    }
    if (method === 'GET' && rest[1] === 'dashboard' && rest[2] === 'overview') {
      const catCounts = new Map<string, number>();
      DEMO_DB.complaints.forEach((c) => {
        const k = c.categorieResto ?? c.categorieProduit ?? 'AUTRE';
        catCounts.set(k, (catCounts.get(k) ?? 0) + 1);
      });
      const by = (s: string) => DEMO_DB.complaints.filter((c) => c.statut === s).length;
      return ok({
        totalUtilisateurs: 1280 + DEMO_DB.users.length,
        utilisateursClients: 1100 + DEMO_DB.users.filter((u) => u.role === 'CLIENT').length,
        utilisateursVendeurs: 180 + DEMO_DB.users.filter((u) => u.role === 'VENDEUR').length,
        totalRestaurants: DEMO_DB.restaurants.length,
        totalVendeurs: DEMO_DB.vendors.length,
        reclamationsEnAttente: by('EN_ATTENTE'),
        reclamationsPubliees: by('PUBLIEE'),
        reclamationsResolues: by('RESOLUE'),
        reclamationsRejetees: by('REJETEE'),
        signalementsEnAttente: DEMO_DB.abuses.filter((a) => !a.traite).length,
        verificationsEnAttente: DEMO_DB.vendors.filter((v) => v.verificationDemandee).length,
        parCategorie: [...catCounts.entries()].map(([label, valeur]) => ({ label, valeur })),
        timeline30j: timeline(DEMO_DB.complaints),
      }, req.url);
    }
    if (method === 'GET' && rest[1] === 'abuse-reports') {
      return ok(pageOf(DEMO_DB.abuses.filter((a) => !a.traite)), req.url);
    }
    if (method === 'PATCH' && rest[1] === 'abuse-reports' && rest[3] === 'handle') {
      const a = DEMO_DB.abuses.find((x) => x.id === rest[2]);
      if (!a) return fail(404, 'Signalement introuvable', req.url);
      a.traite = Boolean(body['traite']);
      return ok(a, req.url);
    }
    if (method === 'GET' && rest[1] === 'users') return ok(pageOf(DEMO_DB.users), req.url);
    if (method === 'PATCH' && rest[1] === 'users' && rest[3] === 'ban') {
      const u = DEMO_DB.users.find((x) => x.id === rest[2]);
      if (!u) return fail(404, 'Utilisateur introuvable', req.url);
      u.banni = Boolean(body['banni']);
      return ok(u, req.url);
    }
    if (method === 'GET' && rest[1] === 'categories') return ok(DEMO_DB.categories, req.url);
    if (method === 'PATCH' && rest[1] === 'categories') {
      const c = DEMO_DB.categories.find((x) => x.id === rest[2]);
      if (!c) return fail(404, 'Catégorie introuvable', req.url);
      Object.assign(c, body);
      return ok(c, req.url);
    }
    if (method === 'PATCH' && rest[1] === 'vendors' && rest[3] === 'verify') {
      const v = DEMO_DB.vendors.find((x) => x.id === rest[2]);
      if (!v) return fail(404, 'Vendeur introuvable', req.url);
      v.verifie = Boolean(body['verifie']);
      v.verificationDemandee = false;
      return ok(v, req.url);
    }
    if (method === 'GET' && rest[1] === 'exports' && rest[2] === 'complaints.csv') {
      const rows = DEMO_DB.complaints.map((c) => [
        c.id, c.type, c.restaurantNom ?? c.vendorNom ?? '', c.categorieResto ?? c.categorieProduit ?? '',
        c.note, c.statut, `${c.auteurPrenom} ${c.auteurNom}`, c.createdAt,
      ].join(','));
      const csv = '﻿id,type,cible,categorie,note,statut,auteur,date_creation\n' + rows.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=UTF-8' });
      return of(new HttpResponse({ body: blob as never, status: 200, url: req.url }));
    }
  }

  return fail(404, `Démo : endpoint non simulé (${method} /${rest.join('/')})`, req.url);
};
