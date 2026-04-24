import {
  Component, OnInit, OnDestroy, AfterViewInit,
  inject, signal, ElementRef, ViewChild, NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import * as L from 'leaflet';

import { PuntosService }   from '@core/services/puntos.service';
import { RutasService }    from '@core/services/rutas.service';
import { ToastService }    from '@core/services/toast.service';
import { Punto, PuntoCreate, RutaVRP, RespuestaVRP, ConfirmarRutas } from '@core/models';

// Paleta de colores por ruta
const RUTA_COLORS = ['#16a34a','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];

// Fix Leaflet default marker icon (necesario en Angular)
const iconDefault = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconDefault;

@Component({
  selector: 'app-mapa',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="mapa-shell">
      <!-- PANEL IZQUIERDO -->
      <div class="panel">
        <div class="panel-header">
          <h2>🗺️ Mapa & Rutas</h2>
          <p>Puntos de recolección y optimización VRP</p>
        </div>

        <!-- ACCIONES -->
        <div class="panel-section">
          <div class="card-title">Acciones</div>
          <div class="btn-group">
            <button class="btn btn-primary" (click)="optimizarRutas()" [disabled]="optimizando()">
              {{ optimizando() ? '⏳ Optimizando...' : '⚡ Optimizar Rutas' }}
            </button>
            <button class="btn btn-ghost" (click)="cargarPuntos()">🔄 Recargar</button>
          </div>
          <div class="btn-group" style="margin-top:8px">
            <button class="btn btn-ghost btn-sm" (click)="generarSeed()">🌱 Generar 20 puntos</button>
            <button class="btn btn-danger btn-sm" (click)="limpiarPuntos()">🗑️ Limpiar todos</button>
          </div>
          <p class="hint">💡 Clic en el mapa para agregar un punto</p>
        </div>

        <!-- ESTADÍSTICAS -->
        <div class="panel-section">
          <div class="card-title">Puntos ({{ puntos().length }})</div>
          <div class="stats-row">
            <div class="stat-item">
              <span class="stat-val">{{ totalDemanda() | number }}</span>
              <span class="stat-lbl">kg demanda</span>
            </div>
            <div class="stat-item">
              <span class="stat-val">{{ puntos().length }}</span>
              <span class="stat-lbl">puntos</span>
            </div>
          </div>
        </div>

        <!-- RESULTADO VRP -->
        @if (respuestaVRP()) {
          <div class="panel-section">
            <div class="card-title">Rutas Optimizadas ({{ respuestaVRP()!.rutas.length }})</div>
            @for (ruta of respuestaVRP()!.rutas; track ruta.id_unidad; let i = $index) {
              <div class="ruta-card" [style.border-left-color]="COLORES[i % COLORES.length]">
                <div class="ruta-header">
                  <span class="ruta-placas" [style.color]="COLORES[i % COLORES.length]">
                    🚛 {{ ruta.placas }}
                  </span>
                  <span class="badge badge-green">{{ ruta.puntos.length }} paradas</span>
                </div>
                <div class="ruta-metrics">
                  <span>📍 {{ ruta.distancia_total_km | number:'1.1-1' }} km</span>
                  <span>⏱️ {{ ruta.tiempo_total_min }} min</span>
                  <span>💰 $<span>{{ ruta.costo_estimado | number:'1.2-2' }}</span></span>
                  <span>⚖️ {{ ruta.carga_total_kg | number }} kg</span>
                </div>
              </div>
            }
            @if (respuestaVRP()!.puntos_sin_ruta.length > 0) {
              <div class="sin-ruta-warn">
                ⚠️ {{ respuestaVRP()!.puntos_sin_ruta.length }} puntos sin asignar
                (capacidad insuficiente)
              </div>
            }
            <button class="btn btn-primary" style="width:100%;margin-top:10px"
              (click)="confirmarRutas()">
              ✅ Confirmar y Guardar Rutas
            </button>
          </div>
        }

        <!-- LISTA DE PUNTOS -->
        <div class="panel-section">
          <div class="card-title">Lista de Puntos</div>
          <div class="puntos-list">
            @if (puntos().length === 0) {
              <div class="empty"><p>Sin puntos registrados</p></div>
            }
            @for (p of puntos(); track p.id_punto) {
              <div class="punto-row" (click)="centrarEnPunto(p)">
                <div class="punto-info">
                  <span class="punto-nombre">{{ p.nombre_sector ?? 'Sin nombre' }}</span>
                  <span class="punto-coords">{{ p.latitud | number:'1.4-4' }}, {{ p.longitud | number:'1.4-4' }}</span>
                </div>
                <div class="punto-actions">
                  <span class="badge badge-gray">{{ p.volumen_estimado_kg | number }} kg</span>
                  <button class="btn btn-danger btn-sm" (click)="eliminarPunto($event, p.id_punto)">✕</button>
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- MAPA -->
      <div class="map-container" #mapEl></div>
    </div>

    <!-- MODAL: Agregar punto -->
    @if (modalAbierto()) {
      <div class="modal-overlay" (click)="cerrarModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h2>📍 Nuevo Punto de Recolección</h2>
          <form [formGroup]="puntoForm" (ngSubmit)="guardarPunto()">
            <div class="form-group">
              <label>Nombre del sector *</label>
              <input class="form-control" formControlName="nombre_sector" placeholder="Ej: Colonia Centro">
              @if (puntoForm.get('nombre_sector')?.invalid && puntoForm.get('nombre_sector')?.touched) {
                <div class="form-error">El nombre es requerido</div>
              }
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label>Latitud</label>
                <input class="form-control" formControlName="latitud" readonly>
              </div>
              <div class="form-group">
                <label>Longitud</label>
                <input class="form-control" formControlName="longitud" readonly>
              </div>
            </div>
            <div class="form-group">
              <label>Volumen estimado (kg) *</label>
              <input class="form-control" type="number" formControlName="volumen_estimado_kg"
                placeholder="Ej: 80">
              @if (puntoForm.get('volumen_estimado_kg')?.invalid && puntoForm.get('volumen_estimado_kg')?.touched) {
                <div class="form-error">Ingresa un valor mayor a 0</div>
              }
            </div>
            <div class="form-group">
              <label>Tipo de residuo</label>
              <select class="form-control" formControlName="tipo_residuo">
                <option value="organico">Orgánico</option>
                <option value="inorganico">Inorgánico</option>
                <option value="mixto">Mixto</option>
              </select>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="cerrarModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="puntoForm.invalid || guardando()">
                {{ guardando() ? 'Guardando...' : 'Guardar Punto' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .mapa-shell { display:flex; height:100vh; overflow:hidden; }

    /* PANEL */
    .panel {
      width: 340px; min-width:340px; height:100%;
      overflow-y:auto; background:var(--clr-surface);
      border-right:1px solid var(--clr-border);
      display:flex; flex-direction:column;
    }
    .panel-header { padding:20px 20px 12px; border-bottom:1px solid var(--clr-border); }
    .panel-header h2 { font-size:16px; font-weight:700; }
    .panel-header p  { font-size:12px; color:var(--clr-muted); margin-top:2px; }
    .panel-section { padding:16px 20px; border-bottom:1px solid var(--clr-border); }

    .btn-group { display:flex; gap:8px; flex-wrap:wrap; }
    .hint { font-size:12px; color:var(--clr-muted); margin-top:8px; }

    .stats-row { display:flex; gap:16px; margin-top:8px; }
    .stat-item { flex:1; background:var(--clr-bg); border-radius:8px; padding:10px;
      text-align:center; }
    .stat-val { display:block; font-size:20px; font-weight:700; color:var(--clr-primary); }
    .stat-lbl { font-size:11px; color:var(--clr-muted); }

    /* Ruta cards */
    .ruta-card {
      background:var(--clr-bg); border-radius:8px;
      border-left:4px solid var(--clr-primary);
      padding:10px 12px; margin-bottom:8px;
    }
    .ruta-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
    .ruta-placas { font-weight:700; font-size:14px; }
    .ruta-metrics { display:flex; flex-wrap:wrap; gap:8px; font-size:12px; color:var(--clr-muted); }
    .sin-ruta-warn {
      background:#fef3c7; border:1px solid #fcd34d; border-radius:8px;
      padding:8px 12px; font-size:12px; color:#92400e; margin-top:8px;
    }

    /* Puntos list */
    .puntos-list { display:flex; flex-direction:column; gap:6px; max-height:300px; overflow-y:auto; }
    .punto-row {
      display:flex; justify-content:space-between; align-items:center;
      padding:8px 10px; background:var(--clr-bg); border-radius:7px;
      cursor:pointer; transition:background .15s;
    }
    .punto-row:hover { background:#e2e8f0; }
    .punto-info { display:flex; flex-direction:column; gap:2px; }
    .punto-nombre { font-size:13px; font-weight:500; }
    .punto-coords { font-size:11px; color:var(--clr-muted); font-family:monospace; }
    .punto-actions { display:flex; align-items:center; gap:6px; }

    /* MAP */
    .map-container { flex:1; height:100%; z-index:0; }
  `]
})
export class MapaComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  private puntosSvc = inject(PuntosService);
  private rutasSvc  = inject(RutasService);
  private toast     = inject(ToastService);
  private zone      = inject(NgZone);
  private fb        = inject(FormBuilder);

  COLORES = RUTA_COLORS;

  puntos       = signal<Punto[]>([]);
  optimizando  = signal(false);
  respuestaVRP = signal<RespuestaVRP | null>(null);
  modalAbierto = signal(false);
  guardando    = signal(false);

  private map!: L.Map;
  private marcadores: L.Marker[] = [];
  private rutaLayers: L.LayerGroup[] = [];
  private clickedLatLng: L.LatLng | null = null;

  puntoForm = this.fb.group({
    nombre_sector:       ['', Validators.required],
    latitud:             [{ value: 0, disabled: true }],
    longitud:            [{ value: 0, disabled: true }],
    volumen_estimado_kg: [50, [Validators.required, Validators.min(1)]],
    tipo_residuo:        ['organico'],
  });

  ngOnInit() { this.cargarPuntos(); }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      this.map = L.map(this.mapEl.nativeElement, {
        center: [19.817, -97.359],
        zoom: 13,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(this.map);

      // Marcador del depósito
      L.marker([19.817, -97.359], {
        icon: L.divIcon({
          html: '<div style="background:#0f1923;color:#4ade80;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #4ade80">🏭</div>',
          iconSize: [32, 32], iconAnchor: [16, 16], className: ''
        })
      }).addTo(this.map).bindPopup('<b>Depósito Central</b><br>Teziutlán, Puebla');

      this.map.on('click', (e: L.LeafletMouseEvent) => {
        this.zone.run(() => this.onMapClick(e.latlng));
      });
    });
  }

  ngOnDestroy() { this.map?.remove(); }

  cargarPuntos() {
    this.puntosSvc.getAll().subscribe(pts => {
      this.puntos.set(pts);
      this.renderMarcadores(pts);
    });
  }

  private renderMarcadores(pts: Punto[]) {
    this.marcadores.forEach(m => m.remove());
    this.marcadores = [];

    pts.forEach(p => {
      const m = L.marker([+p.latitud, +p.longitud])
        .addTo(this.map)
        .bindPopup(`
          <b>${p.nombre_sector ?? 'Punto ' + p.id_punto}</b><br>
          Volumen: <b>${p.volumen_estimado_kg} kg</b><br>
          Tipo: ${p.tipo_residuo}<br>
          <small>${p.latitud}, ${p.longitud}</small>
        `);
      this.marcadores.push(m);
    });
  }

  private renderRutas(rutas: RutaVRP[]) {
    this.rutaLayers.forEach(l => l.remove());
    this.rutaLayers = [];

    rutas.forEach((ruta, i) => {
      const color = RUTA_COLORS[i % RUTA_COLORS.length];
      const grupo = L.layerGroup().addTo(this.map);

      // Depósito → primer punto → ... → último punto → depósito
      const deposito: [number, number] = [19.817, -97.359];
      const coords: [number, number][] = [
        deposito,
        ...ruta.puntos.map(p => [p.lat, p.lon] as [number, number]),
        deposito,
      ];

      // Línea de ruta
      L.polyline(coords, { color, weight: 3, opacity: .85, dashArray: '6 4' })
        .addTo(grupo);

      // Marcadores numerados
      ruta.puntos.forEach((p, idx) => {
        L.marker([p.lat, p.lon], {
          icon: L.divIcon({
            html: `<div style="background:${color};color:#fff;width:26px;height:26px;
              border-radius:50%;display:flex;align-items:center;justify-content:center;
              font-size:11px;font-weight:700;border:2px solid #fff;
              box-shadow:0 2px 4px rgba(0,0,0,.3)">${idx + 1}</div>`,
            iconSize: [26, 26], iconAnchor: [13, 13], className: ''
          })
        }).addTo(grupo)
          .bindPopup(`
            <b>${p.nombre ?? 'Punto ' + p.id}</b><br>
            Parada #${idx + 1} — ${ruta.placas}<br>
            Demanda: <b>${p.demanda_kg} kg</b>
          `);
      });

      this.rutaLayers.push(grupo);
    });
  }

  optimizarRutas() {
    this.optimizando.set(true);
    this.rutasSvc.optimizar().subscribe({
      next: (resp) => {
        this.respuestaVRP.set(resp);
        this.renderRutas(resp.rutas);
        this.toast.success(`✅ ${resp.rutas.length} ruta(s) optimizadas — ${resp.total_puntos} puntos cubiertos`);
        this.optimizando.set(false);
      },
      error: () => this.optimizando.set(false)
    });
  }

  confirmarRutas() {
    const resp = this.respuestaVRP();
    if (!resp) return;

    const hoy = new Date().toISOString().split('T')[0];
    const payload: ConfirmarRutas = {
      fecha: hoy,
      rutas: resp.rutas.map(r => ({
        id_unidad:          r.id_unidad,
        distancia_total_km: r.distancia_total_km,
        tiempo_total_min:   r.tiempo_total_min,
        costo_estimado:     r.costo_estimado,
        puntos_orden:       r.puntos.map(p => p.id),
      }))
    };

    this.rutasSvc.confirmar(payload).subscribe({
      next: (res) => {
        this.toast.success(`Rutas guardadas — IDs: ${res.ids_ruta.join(', ')}`);
        this.respuestaVRP.set(null);
      }
    });
  }

  generarSeed() {
    this.puntosSvc.seed(20).subscribe(r => {
      this.toast.success(r.mensaje);
      this.cargarPuntos();
    });
  }

  limpiarPuntos() {
    if (!confirm('¿Eliminar todos los puntos? Esta acción no se puede deshacer.')) return;
    this.puntosSvc.limpiar().subscribe(r => {
      this.toast.info(r.mensaje);
      this.puntos.set([]);
      this.marcadores.forEach(m => m.remove());
      this.marcadores = [];
      this.rutaLayers.forEach(l => l.remove());
      this.rutaLayers = [];
      this.respuestaVRP.set(null);
    });
  }

  eliminarPunto(event: Event, id: number) {
    event.stopPropagation();
    this.puntosSvc.delete(id).subscribe(() => {
      this.toast.success('Punto eliminado');
      this.cargarPuntos();
    });
  }

  centrarEnPunto(p: Punto) {
    this.map.setView([+p.latitud, +p.longitud], 15);
  }

  totalDemanda(): number {
    return this.puntos().reduce((s, p) => s + (p.volumen_estimado_kg ?? 0), 0);
  }

  private onMapClick(latlng: L.LatLng) {
    this.clickedLatLng = latlng;
    this.puntoForm.patchValue({
      latitud:  latlng.lat,
      longitud: latlng.lng,
    });
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.puntoForm.reset({ volumen_estimado_kg: 50, tipo_residuo: 'organico' });
  }

  guardarPunto() {
    if (this.puntoForm.invalid || !this.clickedLatLng) return;
    this.guardando.set(true);

    const raw = this.puntoForm.getRawValue();
    const payload: PuntoCreate = {
      nombre_sector:       raw.nombre_sector!,
      latitud:             raw.latitud!,
      longitud:            raw.longitud!,
      volumen_estimado_kg: raw.volumen_estimado_kg!,
      tipo_residuo:        raw.tipo_residuo!,
    };

    this.puntosSvc.create(payload).subscribe({
      next: () => {
        this.toast.success('Punto agregado correctamente');
        this.cerrarModal();
        this.cargarPuntos();
        this.guardando.set(false);
      },
      error: () => this.guardando.set(false)
    });
  }
}
