import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page, Restaurant } from '../models/models';

export interface RestaurantSearchParams {
  ville?: string; cuisine?: string; minNote?: number; q?: string;
  page?: number; size?: number;
}

@Injectable({ providedIn: 'root' })
export class RestaurantService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/restaurants`;

  search(params: RestaurantSearchParams): Observable<Page<Restaurant>> {
    let httpParams = new HttpParams();
    if (params.ville) httpParams = httpParams.set('ville', params.ville);
    if (params.cuisine) httpParams = httpParams.set('cuisine', params.cuisine);
    if (params.minNote != null) httpParams = httpParams.set('minNote', String(params.minNote));
    if (params.q) httpParams = httpParams.set('q', params.q);
    httpParams = httpParams
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 20));
    return this.http.get<Page<Restaurant>>(this.api, { params: httpParams });
  }

  getById(id: string): Observable<Restaurant> {
    return this.http.get<Restaurant>(`${this.api}/${id}`);
  }

  topBest(): Observable<Restaurant[]> {
    return this.http.get<Restaurant[]>(`${this.api}/top-best`);
  }

  topWorst(): Observable<Restaurant[]> {
    return this.http.get<Restaurant[]>(`${this.api}/top-worst`);
  }

  create(payload: Partial<Restaurant>): Observable<Restaurant> {
    return this.http.post<Restaurant>(this.api, payload);
  }

  update(id: string, payload: Partial<Restaurant>): Observable<Restaurant> {
    return this.http.put<Restaurant>(`${this.api}/${id}`, payload);
  }
}
