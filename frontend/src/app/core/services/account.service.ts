import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppNotification, Complaint, Favorite, Page, User } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/users/me`;

  updateProfile(payload: Partial<User>): Observable<User> {
    return this.http.put<User>(this.api, payload);
  }

  myComplaints(page = 0, size = 20): Observable<Page<Complaint>> {
    return this.http.get<Page<Complaint>>(`${this.api}/complaints`, {
      params: new HttpParams().set('page', String(page)).set('size', String(size)),
    });
  }

  followRestaurant(id: string): Observable<void> {
    return this.http.post<void>(`${this.api}/favorites/restaurants/${id}`, {});
  }

  followVendor(id: string): Observable<void> {
    return this.http.post<void>(`${this.api}/favorites/vendors/${id}`, {});
  }

  favorites(): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${this.api}/favorites`);
  }

  notifications(page = 0, size = 20): Observable<Page<AppNotification>> {
    return this.http.get<Page<AppNotification>>(`${this.api}/notifications`, {
      params: new HttpParams().set('page', String(page)).set('size', String(size)),
    });
  }

  markAllNotificationsRead(): Observable<void> {
    return this.http.post<void>(`${this.api}/notifications/read-all`, {});
  }

  unreadCount(): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(`${this.api}/notifications/unread-count`);
  }
}
