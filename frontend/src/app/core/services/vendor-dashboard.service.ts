import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Complaint, Page, VendorOverview } from '../models/models';

@Injectable({ providedIn: 'root' })
export class VendorDashboardService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/vendor-dashboard`;

  overview(): Observable<VendorOverview> {
    return this.http.get<VendorOverview>(`${this.api}/overview`);
  }

  receivedComplaints(page = 0, size = 20): Observable<Page<Complaint>> {
    return this.http.get<Page<Complaint>>(`${this.api}/complaints`, { params: { page, size } });
  }
}
