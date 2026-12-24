import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OnlineVendor, Page } from '../models/models';

export interface VendorSearchParams {
  plateforme?: string; ville?: string; minNote?: number; q?: string;
  page?: number; size?: number;
}

@Injectable({ providedIn: 'root' })
export class VendorService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/vendors`;

  search(params: VendorSearchParams): Observable<Page<OnlineVendor>> {
    let p = new HttpParams();
    if (params.plateforme) p = p.set('plateforme', params.plateforme);
    if (params.ville) p = p.set('ville', params.ville);
    if (params.minNote != null) p = p.set('minNote', String(params.minNote));
    if (params.q) p = p.set('q', params.q);
    p = p.set('page', String(params.page ?? 0)).set('size', String(params.size ?? 20));
    return this.http.get<Page<OnlineVendor>>(this.api, { params: p });
  }

  getById(id: string): Observable<OnlineVendor> {
    return this.http.get<OnlineVendor>(`${this.api}/${id}`);
  }

  topReliable(): Observable<OnlineVendor[]> {
    return this.http.get<OnlineVendor[]>(`${this.api}/top-reliable`);
  }

  topWorst(): Observable<OnlineVendor[]> {
    return this.http.get<OnlineVendor[]>(`${this.api}/top-worst`);
  }

  create(payload: Partial<OnlineVendor>): Observable<OnlineVendor> {
    return this.http.post<OnlineVendor>(this.api, payload);
  }

  update(id: string, payload: Partial<OnlineVendor>): Observable<OnlineVendor> {
    return this.http.put<OnlineVendor>(`${this.api}/${id}`, payload);
  }

  requestVerification(id: string): Observable<OnlineVendor> {
    return this.http.post<OnlineVendor>(`${this.api}/${id}/verification-request`, {});
  }
}
