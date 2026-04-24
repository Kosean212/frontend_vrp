import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BiocharService } from '@core/services/biochar.service';
import { RecoleccionesService } from '@core/services/recolecciones.service';
import { RutasService } from '@core/services/rutas.service';
import { UnidadesService } from '@core/services/unidades.service';
import { ReporteOperativo, Recoleccion, RutaHistorial, Unidad } from '@core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Dashboard Operativo</h1>
        <p>Resumen en tiempo real del sistema de recolección y producción de biochar</p>
      </div>

      @if (loading()) {
        <div class="spinner"></div>
      } @else if (reporte()) {
        <!-- KPI CARDS -->
        <div class="grid-4" style="margin-bottom:24px">
          <div class="card kpi-card">
            <div class="kpi-icon kpi-green">♻️</div>
            <div class="kpi-label">Recolecciones</div>
            <div class="kpi-value">{{ reporte()!.total_recolecciones }}</div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon kpi-blue">⚖️</div>
            <div class="kpi-label">Peso Captado</div>
            <div class="kpi-value">{{ reporte()!.total_peso_kg | number:'1.0-0' }} <small>kg</small></div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon kpi-amber">🔥</div>
            <div class="kpi-label">Biochar Estimado</div>
            <div class="kpi-value">{{ reporte()!.total_biochar_estimado_kg | number:'1.0-0' }} <small>kg</small></div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon kpi-purple">💰</div>
            <div class="kpi-label">Costo Total</div>
            <div class="kpi-value">$<span>{{ reporte()!.costo_total | number:'1.2-2' }}</span></div>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:24px">
          <!-- Eficiencia -->
          <div class="card">
            <div class="card-title">Eficiencia de Producción</div>
            <div class="eff-row">
              <div class="eff-bar-wrap">
                <div class="eff-bar"
                  [style.width.%]="reporte()!.eficiencia_promedio_pct ?? 0">
                </div>
              </div>
              <span class="eff-pct">
                {{ reporte()!.eficiencia_promedio_pct !== null
                    ? (reporte()!.eficiencia_promedio_pct | number:'1.1-1') + '%'
                    : 'Sin datos' }}
              </span>
            </div>
            <div style="margin-top:12px;font-size:13px;color:var(--clr-muted)">
              Distancia total acumulada:
              <strong>{{ reporte()!.total_distancia_km | number:'1.1-1' }} km</strong>
            </div>
          </div>

          <!-- Unidades -->
          <div class="card">
            <div class="card-title">Estado de Flota</div>
            @if (unidades().length === 0) {
              <div class="empty"><p>Sin unidades registradas</p></div>
            } @else {
              <div class="flota-list">
                @for (u of unidades(); track u.id_unidad) {
                  <div class="flota-row">
                    <span class="flota-placas">🚛 {{ u.placas }}</span>
                    <span [class]="badgeEstado(u.estado)">{{ u.estado }}</span>
                    <span class="flota-cap">{{ u.capacidad_max_kg | number }} kg</span>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Últimas recolecciones -->
        <div class="card" style="margin-bottom:24px">
          <div class="card-title">Últimas Recolecciones</div>
          @if (recolecciones().length === 0) {
            <div class="empty">
              <p>Sin recolecciones registradas aún</p>
              <a routerLink="/mapa" class="btn btn-primary btn-sm" style="margin-top:12px">
                Ir al Mapa → Optimizar
              </a>
            </div>
          } @else {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Ruta</th>
                    <th>Fecha</th>
                    <th>Peso (kg)</th>
                    <th>Biochar Est.</th>
                    <th>Capacidad %</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of recolecciones().slice(0, 8); track r.id_recoleccion) {
                    <tr>
                      <td>{{ r.id_recoleccion }}</td>
                      <td><span class="badge badge-blue">Ruta {{ r.id_ruta }}</span></td>
                      <td>{{ r.fecha_recoleccion | date:'dd/MM/yyyy HH:mm' }}</td>
                      <td><strong>{{ r.peso_captado_kg | number:'1.0-0' }}</strong></td>
                      <td style="color:var(--clr-primary)">{{ r.biochar_estimado_kg | number:'1.1-1' }} kg</td>
                      <td>
                        @if (r.porcentaje_capacidad_utilizada !== null) {
                          <div class="mini-bar-wrap">
                            <div class="mini-bar" [style.width.%]="r.porcentaje_capacidad_utilizada"></div>
                            <span>{{ r.porcentaje_capacidad_utilizada | number:'1.1-1' }}%</span>
                          </div>
                        } @else { — }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Historial de Rutas -->
        <div class="card">
          <div class="card-title">Historial de Rutas</div>
          @if (historial().length === 0) {
            <div class="empty"><p>Sin rutas confirmadas aún</p></div>
          } @else {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID Ruta</th>
                    <th>Fecha</th>
                    <th>Distancia</th>
                    <th>Tiempo</th>
                    <th>Costo</th>
                    <th>Puntos</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of historial().slice(0, 6); track r.id_ruta) {
                    <tr>
                      <td><span class="badge badge-gray">#{{ r.id_ruta }}</span></td>
                      <td>{{ r.fecha | date:'dd/MM/yyyy' }}</td>
                      <td>{{ r.distancia_total_km | number:'1.1-1' }} km</td>
                      <td>{{ r.tiempo_total_min }} min</td>
                      <td>$<span>{{ r.costo_estimado | number:'1.2-2' }}</span></td>
                      <td><span class="badge badge-blue">{{ r.puntos.length }} paradas</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .kpi-card { display:flex; flex-direction:column; align-items:flex-start; gap:6px; }
    .kpi-icon { font-size:24px; width:44px; height:44px; border-radius:10px;
      display:flex; align-items:center; justify-content:center; }
    .kpi-green  { background:#dcfce7; }
    .kpi-blue   { background:#dbeafe; }
    .kpi-amber  { background:#fef3c7; }
    .kpi-purple { background:#ede9fe; }
    .kpi-label  { font-size:12px; color:var(--clr-muted); font-weight:500; text-transform:uppercase; letter-spacing:.05em; }
    .kpi-value  { font-size:28px; font-weight:700; color:var(--clr-text); line-height:1; }
    .kpi-value small { font-size:14px; font-weight:400; color:var(--clr-muted); }

    .eff-row { display:flex; align-items:center; gap:12px; margin-top:8px; }
    .eff-bar-wrap { flex:1; height:10px; background:var(--clr-border); border-radius:99px; overflow:hidden; }
    .eff-bar { height:100%; background:var(--clr-primary); border-radius:99px; transition:width .6s; }
    .eff-pct { font-size:20px; font-weight:700; min-width:60px; text-align:right; }

    .flota-list { display:flex; flex-direction:column; gap:8px; }
    .flota-row { display:flex; align-items:center; gap:10px; padding:6px 0;
      border-bottom:1px solid var(--clr-border); }
    .flota-row:last-child { border:none; }
    .flota-placas { font-weight:600; font-size:14px; flex:1; }
    .flota-cap { font-size:12px; color:var(--clr-muted); }

    .mini-bar-wrap { display:flex; align-items:center; gap:6px; }
    .mini-bar-wrap > div { width:60px; height:6px; background:var(--clr-border); border-radius:99px; overflow:hidden; }
    .mini-bar { height:100%; background:var(--clr-info); border-radius:99px; }
    .mini-bar-wrap span { font-size:12px; color:var(--clr-muted); }
  `]
})
export class DashboardComponent implements OnInit {
  private biocharSvc      = inject(BiocharService);
  private recoleccionesSvc = inject(RecoleccionesService);
  private rutasSvc        = inject(RutasService);
  private unidadesSvc     = inject(UnidadesService);

  loading       = signal(true);
  reporte       = signal<ReporteOperativo | null>(null);
  recolecciones = signal<Recoleccion[]>([]);
  historial     = signal<RutaHistorial[]>([]);
  unidades      = signal<Unidad[]>([]);

  ngOnInit() {
    this.biocharSvc.getReporte().subscribe(r => this.reporte.set(r));
    this.recoleccionesSvc.getAll().subscribe(r => this.recolecciones.set(r));
    this.rutasSvc.historial().subscribe(r => this.historial.set(r));
    this.unidadesSvc.getAll().subscribe(u => {
      this.unidades.set(u);
      this.loading.set(false);
    });
  }

  badgeEstado(estado: string): string {
    const map: Record<string, string> = {
      disponible:   'badge badge-green',
      en_ruta:      'badge badge-blue',
      mantenimiento:'badge badge-yellow',
    };
    return map[estado] ?? 'badge badge-gray';
  }
}
