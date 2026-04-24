import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RecoleccionesService } from '@core/services/recolecciones.service';
import { RutasService }         from '@core/services/rutas.service';
import { ToastService }         from '@core/services/toast.service';
import { Recoleccion, RecoleccionCreate, RutaHistorial } from '@core/models';

@Component({
  selector: 'app-recolecciones',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page">
      <div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <h1>♻️ Recolecciones</h1>
          <p>Registro de resultados reales de cada ruta ejecutada</p>
        </div>
        <button class="btn btn-primary" (click)="abrirModal()">+ Registrar Recolección</button>
      </div>

      @if (loading()) {
        <div class="spinner"></div>
      } @else {
        <!-- Resumen rápido -->
        <div class="grid-3" style="margin-bottom:24px">
          <div class="card" style="text-align:center;padding:16px">
            <div style="font-size:28px;font-weight:800;color:var(--clr-primary)">
              {{ totalPeso() | number:'1.0-0' }}
            </div>
            <div style="font-size:12px;color:var(--clr-muted)">KG TOTAL CAPTADOS</div>
          </div>
          <div class="card" style="text-align:center;padding:16px">
            <div style="font-size:28px;font-weight:800;color:#f59e0b">
              {{ totalBiochar() | number:'1.0-0' }}
            </div>
            <div style="font-size:12px;color:var(--clr-muted)">KG BIOCHAR ESTIMADO</div>
          </div>
          <div class="card" style="text-align:center;padding:16px">
            <div style="font-size:28px;font-weight:800;color:var(--clr-info)">
              {{ recolecciones().length }}
            </div>
            <div style="font-size:12px;color:var(--clr-muted)">TOTAL RECOLECCIONES</div>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Ruta</th>
                  <th>Fecha</th>
                  <th>Peso (kg)</th>
                  <th>Biochar Est.</th>
                  <th>Tiempo</th>
                  <th>Combustible (L)</th>
                  <th>Costo Op.</th>
                  <th>Capacidad %</th>
                </tr>
              </thead>
              <tbody>
                @for (r of recolecciones(); track r.id_recoleccion) {
                  <tr>
                    <td>{{ r.id_recoleccion }}</td>
                    <td><span class="badge badge-blue">Ruta #{{ r.id_ruta }}</span></td>
                    <td>{{ r.fecha_recoleccion | date:'dd/MM/yy HH:mm' }}</td>
                    <td><strong>{{ r.peso_captado_kg | number:'1.0-0' }}</strong></td>
                    <td style="color:var(--clr-primary)">
                      {{ r.biochar_estimado_kg | number:'1.1-1' }} kg
                    </td>
                    <td>{{ r.tiempo_empleado_min ?? '—' }} min</td>
                    <td>{{ r.consumo_combustible_l ?? '—' }}</td>
                    <td>{{ r.costo_operativo ? ('$' + (r.costo_operativo | number:'1.2-2')) : '—' }}</td>
                    <td>
                      @if (r.porcentaje_capacidad_utilizada !== null) {
                        {{ r.porcentaje_capacidad_utilizada | number:'1.1-1' }}%
                      } @else { — }
                    </td>
                  </tr>
                }
                @empty {
                  <tr><td colspan="9">
                    <div class="empty"><p>Sin recolecciones registradas</p></div>
                  </td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>

    <!-- MODAL -->
    @if (modalAbierto()) {
      <div class="modal-overlay" (click)="cerrarModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h2>Registrar Recolección</h2>
          <form [formGroup]="form" (ngSubmit)="guardar()">
            <div class="form-group">
              <label>Ruta ejecutada *</label>
              <select class="form-control" formControlName="id_ruta">
                <option value="">— Selecciona una ruta —</option>
                @for (r of rutas(); track r.id_ruta) {
                  <option [value]="r.id_ruta">
                    Ruta #{{ r.id_ruta }} — {{ r.fecha }} ({{ r.puntos.length }} puntos)
                  </option>
                }
              </select>
              @if (form.get('id_ruta')?.invalid && form.get('id_ruta')?.touched) {
                <div class="form-error">Selecciona una ruta</div>
              }
            </div>
            <div class="form-group">
              <label>Peso captado (kg) *</label>
              <input class="form-control" type="number" step="0.01" formControlName="peso_captado_kg">
              @if (form.get('peso_captado_kg')?.invalid && form.get('peso_captado_kg')?.touched) {
                <div class="form-error">Debe ser mayor a 0</div>
              }
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label>Tiempo empleado (min)</label>
                <input class="form-control" type="number" formControlName="tiempo_empleado_min">
              </div>
              <div class="form-group">
                <label>Combustible (L)</label>
                <input class="form-control" type="number" step="0.01" formControlName="consumo_combustible_l">
              </div>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label>Costo operativo ($)</label>
                <input class="form-control" type="number" step="0.01" formControlName="costo_operativo">
              </div>
              <div class="form-group">
                <label>Capacidad utilizada (%)</label>
                <input class="form-control" type="number" step="0.1" min="0" max="100"
                  formControlName="porcentaje_capacidad_utilizada">
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="cerrarModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || guardando()">
                {{ guardando() ? 'Guardando...' : 'Registrar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: []
})
export class RecoleccionesComponent implements OnInit {
  private svc   = inject(RecoleccionesService);
  private rutasSvc = inject(RutasService);
  private toast = inject(ToastService);
  private fb    = inject(FormBuilder);

  recolecciones = signal<Recoleccion[]>([]);
  rutas         = signal<RutaHistorial[]>([]);
  loading       = signal(true);
  modalAbierto  = signal(false);
  guardando     = signal(false);

  form = this.fb.group({
    id_ruta:                       [null, Validators.required],
    peso_captado_kg:               [null, [Validators.required, Validators.min(0.01)]],
    tiempo_empleado_min:           [null as number | null],
    consumo_combustible_l:         [null as number | null],
    costo_operativo:               [null as number | null],
    porcentaje_capacidad_utilizada:[null as number | null],
  });

  ngOnInit() { this.cargar(); }

  cargar() {
    this.svc.getAll().subscribe(r => { this.recolecciones.set(r); this.loading.set(false); });
    this.rutasSvc.historial().subscribe(r => this.rutas.set(r));
  }

  totalPeso()    { return this.recolecciones().reduce((s, r) => s + +r.peso_captado_kg, 0); }
  totalBiochar() { return this.recolecciones().reduce((s, r) => s + +(r.biochar_estimado_kg ?? 0), 0); }

  abrirModal() { this.modalAbierto.set(true); }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.form.reset();
  }

  guardar() {
    if (this.form.invalid) return;
    this.guardando.set(true);
    const v = this.form.value;
    const payload: RecoleccionCreate = {
      id_ruta:        +v.id_ruta!,
      peso_captado_kg: +v.peso_captado_kg!,
      ...(v.tiempo_empleado_min            != null && { tiempo_empleado_min:            +v.tiempo_empleado_min }),
      ...(v.consumo_combustible_l          != null && { consumo_combustible_l:          +v.consumo_combustible_l }),
      ...(v.costo_operativo                != null && { costo_operativo:                +v.costo_operativo }),
      ...(v.porcentaje_capacidad_utilizada != null && { porcentaje_capacidad_utilizada: +v.porcentaje_capacidad_utilizada }),
    };
    this.svc.create(payload).subscribe({
      next: () => {
        this.toast.success('Recolección registrada');
        this.cerrarModal();
        this.cargar();
        this.guardando.set(false);
      },
      error: () => this.guardando.set(false)
    });
  }
}
