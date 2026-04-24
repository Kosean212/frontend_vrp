import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '',         redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard',    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
  { path: 'mapa',         loadComponent: () => import('./features/mapa/mapa.component').then(m => m.MapaComponent) },
  { path: 'unidades',     loadComponent: () => import('./features/unidades/unidades.component').then(m => m.UnidadesComponent) },
  { path: 'recolecciones',loadComponent: () => import('./features/recolecciones/recolecciones.component').then(m => m.RecoleccionesComponent) },
  { path: 'biochar',      loadComponent: () => import('./features/biochar/biochar.component').then(m => m.BiocharComponent) },
  { path: '**',           redirectTo: 'dashboard' }
];
