import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from './core/services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="shell">
      <nav class="sidebar">
        <div class="logo">
          <span class="logo-icon">🌱</span>
          <span class="logo-text">Biochar<br><small>Teziutlán</small></span>
        </div>
        <ul class="nav-links">
          <li><a routerLink="/dashboard" routerLinkActive="active">
            <span class="icon">📊</span> Dashboard
          </a></li>
          <li><a routerLink="/mapa" routerLinkActive="active">
            <span class="icon">🗺️</span> Mapa & Rutas
          </a></li>
          <li><a routerLink="/unidades" routerLinkActive="active">
            <span class="icon">🚛</span> Unidades
          </a></li>
          <li><a routerLink="/recolecciones" routerLinkActive="active">
            <span class="icon">♻️</span> Recolecciones
          </a></li>
          <li><a routerLink="/biochar" routerLinkActive="active">
            <span class="icon">🔥</span> Biochar
          </a></li>
        </ul>
        <div class="sidebar-footer">API v2.0</div>
      </nav>

      <main class="content">
        <router-outlet />
      </main>

      <!-- Toast container -->
      <div class="toast-container">
        @for (t of toast.toasts(); track t.id) {
          <div class="toast toast--{{t.type}}" (click)="toast.remove(t.id)">
            <span class="toast-icon">{{ t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️' }}</span>
            {{ t.message }}
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .shell { display: flex; height: 100vh; overflow: hidden; }

    .sidebar {
      width: 220px; min-width: 220px;
      background: #0f1923;
      color: #e2e8f0;
      display: flex; flex-direction: column;
      padding: 0;
    }
    .logo {
      display: flex; align-items: center; gap: 10px;
      padding: 24px 20px 20px;
      border-bottom: 1px solid #1e2d3d;
    }
    .logo-icon { font-size: 28px; }
    .logo-text { font-size: 16px; font-weight: 700; line-height: 1.2; }
    .logo-text small { font-size: 11px; color: #64a98c; font-weight: 400; }

    .nav-links { list-style: none; padding: 16px 0; margin: 0; flex: 1; }
    .nav-links li a {
      display: flex; align-items: center; gap: 10px;
      padding: 11px 20px;
      color: #94a3b8; text-decoration: none;
      font-size: 14px; font-weight: 500;
      transition: all .18s;
      border-left: 3px solid transparent;
    }
    .nav-links li a:hover { color: #e2e8f0; background: #1e2d3d; }
    .nav-links li a.active {
      color: #4ade80; background: #1e2d3d;
      border-left-color: #4ade80;
    }
    .icon { font-size: 16px; }
    .sidebar-footer {
      padding: 16px 20px; font-size: 11px;
      color: #475569; border-top: 1px solid #1e2d3d;
    }

    .content { flex: 1; overflow-y: auto; background: #f1f5f9; }

    .toast-container {
      position: fixed; bottom: 24px; right: 24px;
      display: flex; flex-direction: column; gap: 8px; z-index: 9999;
    }
    .toast {
      padding: 12px 18px; border-radius: 8px;
      font-size: 14px; font-weight: 500;
      display: flex; align-items: center; gap: 8px;
      cursor: pointer; min-width: 280px;
      box-shadow: 0 4px 12px rgba(0,0,0,.15);
      animation: slideIn .2s ease;
    }
    .toast--success { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .toast--error   { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .toast--info    { background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to   { transform: translateX(0);    opacity: 1; }
    }
  `]
})
export class AppComponent {
  toast = inject(ToastService);
}
