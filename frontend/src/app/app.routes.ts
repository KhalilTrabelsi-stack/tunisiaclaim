import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
    title: 'TunisiaClaim — Réclamations publiques en Tunisie',
  },
  {
    path: 'restaurants',
    loadComponent: () => import('./pages/restaurants/restaurant-list.component').then((m) => m.RestaurantListComponent),
    title: 'Restaurants — TunisiaClaim',
  },
  {
    path: 'restaurants/new',
    loadComponent: () => import('./pages/restaurants/restaurant-form.component').then((m) => m.RestaurantFormComponent),
    canActivate: [roleGuard],
    data: { roles: ['VENDEUR', 'ADMIN'] },
    title: 'Nouveau restaurant — TunisiaClaim',
  },
  {
    path: 'restaurants/:id',
    loadComponent: () => import('./pages/restaurants/restaurant-detail.component').then((m) => m.RestaurantDetailComponent),
  },
  {
    path: 'vendors',
    loadComponent: () => import('./pages/vendors/vendor-list.component').then((m) => m.VendorListComponent),
    title: 'Vendeurs en ligne — TunisiaClaim',
  },
  {
    path: 'vendors/new',
    loadComponent: () => import('./pages/vendors/vendor-form.component').then((m) => m.VendorFormComponent),
    canActivate: [roleGuard],
    data: { roles: ['VENDEUR', 'ADMIN'] },
    title: 'Nouvelle boutique — TunisiaClaim',
  },
  {
    path: 'vendors/:id',
    loadComponent: () => import('./pages/vendors/vendor-detail.component').then((m) => m.VendorDetailComponent),
  },
  {
    path: 'complaints/new',
    loadComponent: () => import('./pages/complaints/complaint-create.component').then((m) => m.ComplaintCreateComponent),
    canActivate: [authGuard],
    title: 'Déposer une réclamation — TunisiaClaim',
  },
  {
    path: 'complaints',
    loadComponent: () => import('./pages/complaints/complaint-list.component').then((m) => m.ComplaintListComponent),
    title: 'Réclamations — TunisiaClaim',
  },
  {
    path: 'complaints/:id',
    loadComponent: () => import('./pages/complaints/complaint-detail.component').then((m) => m.ComplaintDetailComponent),
  },
  {
    path: 'rankings',
    loadComponent: () => import('./pages/rankings/rankings.component').then((m) => m.RankingsComponent),
    title: 'Classements — TunisiaClaim',
  },
  {
    path: 'search',
    loadComponent: () => import('./pages/search/search.component').then((m) => m.SearchComponent),
    title: 'Recherche — TunisiaClaim',
  },
  {
    path: 'auth/login',
    loadComponent: () => import('./pages/auth/login.component').then((m) => m.LoginComponent),
    title: 'Connexion — TunisiaClaim',
  },
  {
    path: 'auth/register',
    loadComponent: () => import('./pages/auth/register.component').then((m) => m.RegisterComponent),
    title: 'Inscription — TunisiaClaim',
  },
  {
    path: 'account',
    loadComponent: () => import('./pages/account/account.component').then((m) => m.AccountComponent),
    canActivate: [authGuard],
    title: 'Mon compte — TunisiaClaim',
  },
  {
    path: 'vendor-dashboard',
    loadComponent: () => import('./pages/vendor-dashboard/vendor-dashboard.component').then((m) => m.VendorDashboardComponent),
    canActivate: [roleGuard],
    data: { roles: ['VENDEUR', 'ADMIN'] },
    title: 'Espace professionnel — TunisiaClaim',
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] },
    title: 'Administration — TunisiaClaim',
  },
  {
    path: 'admin/moderation',
    loadComponent: () => import('./pages/admin/moderation.component').then((m) => m.ModerationComponent),
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] },
    title: 'Modération — TunisiaClaim',
  },
  { path: '**', redirectTo: '' },
];
