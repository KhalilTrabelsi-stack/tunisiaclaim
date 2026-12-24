import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Complaint, ComplaintComment, ComplaintStatus, ConfirmationResult,
  OfficialResponseView, Page,
} from '../models/models';

export interface ComplaintSearchParams {
  type?: string; restaurantId?: string; vendorId?: string;
  categorieResto?: string; categorieProduit?: string; modePaiement?: string;
  q?: string; page?: number; size?: number;
}

@Injectable({ providedIn: 'root' })
export class ComplaintService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/complaints`;

  search(params: ComplaintSearchParams): Observable<Page<Complaint>> {
    let p = new HttpParams();
    const set = (k: string, v?: string) => { if (v) p = p.set(k, v); };
    set('type', params.type); set('restaurantId', params.restaurantId); set('vendorId', params.vendorId);
    set('categorieResto', params.categorieResto); set('categorieProduit', params.categorieProduit);
    set('modePaiement', params.modePaiement); set('q', params.q);
    p = p.set('page', String(params.page ?? 0)).set('size', String(params.size ?? 20));
    return this.http.get<Page<Complaint>>(this.api, { params: p });
  }

  getById(id: string): Observable<Complaint> {
    return this.http.get<Complaint>(`${this.api}/${id}`);
  }

  /** Multipart attendu par le backend : partie `complaint` (JSON) + partie `files` (≤ 5 photos). */
  createRestaurant(payload: Record<string, unknown>, files: File[]): Observable<Complaint> {
    const form = new FormData();
    form.append('complaint', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    files.forEach((f) => form.append('files', f));
    return this.http.post<Complaint>(this.api, form);
  }

  createProduct(payload: Record<string, unknown>, files: File[]): Observable<Complaint> {
    // Endpoint dépôt produit Module 2 (Étape 5), même contrat multipart.
    const form = new FormData();
    form.append('complaint', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    files.forEach((f) => form.append('files', f));
    return this.http.post<Complaint>(`${this.api}/product`, form);
  }

  listComments(id: string): Observable<ComplaintComment[]> {
    return this.http.get<ComplaintComment[]>(`${this.api}/${id}/comments`);
  }

  addComment(id: string, texte: string): Observable<ComplaintComment> {
    return this.http.post<ComplaintComment>(`${this.api}/${id}/comments`, { texte });
  }

  toggleConfirmation(id: string): Observable<ConfirmationResult> {
    return this.http.post<ConfirmationResult>(`${this.api}/${id}/confirmations`, {});
  }

  reportAbuse(id: string, raison: string): Observable<void> {
    return this.http.post<void>(`${this.api}/${id}/report-abuse`, { raison });
  }

  listOfficialResponses(id: string): Observable<OfficialResponseView[]> {
    return this.http.get<OfficialResponseView[]>(`${this.api}/${id}/official-responses`);
  }

  addOfficialResponse(id: string, message: string): Observable<OfficialResponseView> {
    return this.http.post<OfficialResponseView>(`${this.api}/${id}/official-responses`, { message });
  }

  resolveMine(id: string): Observable<Complaint> {
    return this.http.post<Complaint>(`${this.api}/${id}/resolve-mine`, {});
  }

  deleteMine(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }

  // --- Admin (modération de base ; dashboard complet Étape 7) ---
  pendingModeration(page = 0, size = 20): Observable<Page<Complaint>> {
    return this.http.get<Page<Complaint>>(`${environment.apiUrl}/admin/complaints/pending`, {
      params: new HttpParams().set('page', String(page)).set('size', String(size)),
    });
  }

  moderate(id: string, statut: Exclude<ComplaintStatus, 'EN_ATTENTE'>, motifRejet?: string): Observable<Complaint> {
    return this.http.patch<Complaint>(`${environment.apiUrl}/admin/complaints/${id}/moderate`, { statut, motifRejet });
  }
}
