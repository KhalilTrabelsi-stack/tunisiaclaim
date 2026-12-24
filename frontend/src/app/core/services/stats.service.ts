import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicStats } from '../models/models';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);

  getPublicStats(): Observable<PublicStats> {
    return this.http.get<PublicStats>(`${environment.apiUrl}/public/stats`);
  }
}
