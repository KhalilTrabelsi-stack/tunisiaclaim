import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AbuseReport, AdminOverview, ComplaintCategory, Page, User,
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/admin`;

  overview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${this.api}/dashboard/overview`);
  }

  abuseReports(): Observable<Page<AbuseReport>> {
    return this.http.get<Page<AbuseReport>>(`${this.api}/abuse-reports`, { params: { page: 0, size: 50 } });
  }

  handleAbuse(id: string, traite: boolean): Observable<AbuseReport> {
    return this.http.patch<AbuseReport>(`${this.api}/abuse-reports/${id}/handle`, { traite });
  }

  users(): Observable<Page<User>> {
    return this.http.get<Page<User>>(`${this.api}/users`, { params: { page: 0, size: 50 } });
  }

  setBanned(id: string, banni: boolean): Observable<User> {
    return this.http.patch<User>(`${this.api}/users/${id}/ban`, { banni });
  }

  categories(): Observable<ComplaintCategory[]> {
    return this.http.get<ComplaintCategory[]>(`${this.api}/categories`);
  }

  updateCategory(id: string, payload: Partial<ComplaintCategory>): Observable<ComplaintCategory> {
    return this.http.patch<ComplaintCategory>(`${this.api}/categories/${id}`, payload);
  }

  exportComplaintsCsv(): Observable<Blob> {
    return this.http.get(`${this.api}/exports/complaints.csv`, { responseType: 'blob' });
  }
}
