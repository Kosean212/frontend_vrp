import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { UnidadesService } from '@core/services/unidades.service';
import { ToastService } from '@core/services/toast.service';
import { Unidad, UnidadCreate, EstadoUnidad } from '@core/models';

@Component({
  selector: 'app-unidades',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page">
      <div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <h1>🚛 Unidades Vehiculares</h1>
          <p>Gestión de la flota de recolección</p>
        </div>
        <button class="btn btn-primary" (click)="modalAbierto.set(true)">+ Nueva Unidad</button>
      </div>

      @if (loading()) {
        <div class="spinner"></div>
      } @else {
        <!-- Resumen flota -->
        <div class="grid-3" style="margin-bottom:24px">
          <div class="card kpi-mini">
            <span class="kpi-num kpi-green">{{ contarEstado('disponible') }}</span>
            <span class="kpi-lbl">Disponibles</span>
          </div>
          <div class="card kpi-mini">
            <span class="kpi-num kpi-blue">{{ contarEstado('en_ruta') }}</span>
            <span class="kpi-lbl">En Ruta</span>
          </div>
          <div class="card kpi-mini">
            <span class="kpi-num kpi-yellow">{{ contarEstado('mantenimiento') }}</span>
            <span class="kpi-lbl">Mantenimiento</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Placas</th>
                  <th>Modelo</th>
                  <th>Capacidad</th>
                  <th>Rendimiento</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (u of unidades(); track u.id_unidad) {
                  <tr>
                    <td><span class="badge badge-gray">#{{ u.id_unidad }}</span></td>
                    <td><strong>{{ u.placas }}</strong></td>
                    <td>{{ u.modelo ?? '—' }}</td>
                    <td>{{ u.capacidad_max_kg | number }} kg</td>
                    <td>{{ u.rendimiento_km_l }} km/L</td>
                    <td>
                      <select class="estado-select" [value]="u.estado"
                        (change)="cambiarEstado(u.id_unidad, $event)">
                        <option value="disponible">✅ disponible</option>
                        <option value="en_ruta">🚛 en_ruta</option>
                        <option value="mantenimiento">🔧 mantenimiento</option>
                      </select>
                    </td>
                    <td>
                      <button class="btn btn-danger btn-sm"
                        (click)="eliminar(u.id_unidad)">Eliminar</button>
                    </td>
                  </tr>
                }
                @empty {
                  <tr>
                    <td colspan="7">
                      <div class="empty">
                        <p>Sin unidades registradas. Agrega la primera.</p>
                      </div>
                    </td>
                  </tr>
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
          <h2>Nueva Unidad Vehicular</h2>
          <form [formGroup]="form" (ngSubmit)="guardar()">
            <div class="form-group">
              <label>Placas *</label>
              <input class="form-control" formControlName="placas" placeholder="TEZ-07">
              @if (form.get('placas')?.invalid && form.get('placas')?.touched) {
                <div class="form-error">Requerido (máx. 20 caracteres)</div>
              }
            </div>
            <div class="form-group">
              <label>Modelo</label>
              <input class="form-control" formControlName="modelo" placeholder="International 4300">
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label>Capacidad máx. (kg) *</label>
                <input class="form-control" type="number" formControlName="capacidad_max_kg">
                @if (form.get('capacidad_max_kg')?.invalid && form.get('capacidad_max_kg')?.touched) {
                  <div class="form-error">Debe ser mayor a 0</div>
                }
              </div>
              <div class="form-group">
                <label>Rendimiento (km/L) *</label>
                <input class="form-control" type="number" step="0.1" formControlName="rendimiento_km_l">
                @if (form.get('rendimiento_km_l')?.invalid && form.get('rendimiento_km_l')?.touched) {
                  <div class="form-error">Debe ser mayor a 0</div>
                }
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="cerrarModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || guardando()">
                {{ guardando() ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .kpi-mini { text-align:center; padding:16px; }
    .kpi-num  { display:block; font-size:32px; font-weight:800; }
    .kpi-lbl  { font-size:12px; color:var(--clr-muted); text-transform:uppercase; letter-spacing:.05em; }
    .kpi-green  { color:var(--clr-primary); }
    .kpi-blue   { color:var(--clr-info); }
    .kpi-yellow { color:var(--clr-warning); }
    .estado-select {
      border:1px solid var(--clr-border); border-radius:6px;
      padding:4px 8px; font-size:12px; background:var(--clr-bg);
      cursor:pointer;
    }
  `]
})
export class UnidadesComponent implements OnInit {
  private svc   = inject(UnidadesService);
  private toast = inject(ToastService);
  private fb    = inject(FormBuilder);

  unidades    = signal<Unidad[]>([]);
  loading     = signal(true);
  modalAbierto = signal(false);
  guardando   = signal(false);

  form = this.fb.group({
    placas:           ['', [Validators.required, Validators.maxLength(20)]],
    modelo:           [''],
    capacidad_max_kg: [20000, [Validators.required, Validators.min(1)]],
    rendimiento_km_l: [2.5,   [Validators.required, Validators.min(0.1)]],
  });

  ngOnInit() { this.cargar(); }

  cargar() {
    this.svc.getAll().subscribe(u => {
      this.unidades.set(u);
      this.loading.set(false);
    });
  }

  contarEstado(estado: EstadoUnidad): number {
    return this.unidades().filter(u => u.estado === estado).length;
  }

  cambiarEstado(id: number, event: Event) {
    const estado = (event.target as HTMLSelectElement).value as EstadoUnidad;
    this.svc.cambiarEstado(id, estado).subscribe(() => {
      this.toast.success(`Estado actualizado a '${estado}'`);
      this.cargar();
    });
  }

  eliminar(id: number) {
    if (!confirm('¿Eliminar esta unidad?')) return;
    this.svc.delete(id).subscribe(() => {
      this.toast.success('Unidad eliminada');
      this.cargar();
    });
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.form.reset({ capacidad_max_kg: 20000, rendimiento_km_l: 2.5 });
  }

  guardar() {
    if (this.form.invalid) return;
    this.guardando.set(true);
    const v = this.form.value;
    const payload: UnidadCreate = {
      placas:           v.placas!.toUpperCase(),
      modelo:           v.modelo || undefined,
      capacidad_max_kg: v.capacidad_max_kg!,
      rendimiento_km_l: v.rendimiento_km_l!,
    };
    this.svc.create(payload).subscribe({
      next: () => {
        this.toast.success('Unidad registrada');
        this.cerrarModal();
        this.cargar();
        this.guardando.set(false);
      },
      error: () => this.guardando.set(false)
    });
  }
}
