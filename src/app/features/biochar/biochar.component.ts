import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { BiocharService }        from '@core/services/biochar.service';
import { RecoleccionesService }  from '@core/services/recolecciones.service';
import { ToastService }          from '@core/services/toast.service';
import { Lote, LoteCreate, Recoleccion, ProyeccionRow } from '@core/models';

@Component({
  selector: 'app-biochar',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page">
      <div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <h1>🔥 Producción de Biochar</h1>
          <p>Registro de lotes y proyección de rendimiento</p>
        </div>
        <button class="btn btn-primary" (click)="abrirModal()">+ Registrar Lote</button>
      </div>

      @if (loading()) {
        <div class="spinner"></div>
      } @else {

        <!-- Proyección -->
        <div class="card" style="margin-bottom:24px">
          <div class="card-title">Proyección Biochar por Recolección</div>
          @if (proyeccion().length === 0) {
            <div class="empty"><p>Sin datos de proyección aún</p></div>
          } @else {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Recolección</th>
                    <th>Ruta</th>
                    <th>Fecha</th>
                    <th>Peso Captado</th>
                    <th>Biochar Est. (30%)</th>
                    <th>Unidad</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of proyeccion(); track p.id_recoleccion) {
                    <tr>
                      <td>#{{ p.id_recoleccion }}</td>
                      <td><span class="badge badge-blue">Ruta #{{ p.id_ruta }}</span></td>
                      <td>{{ p.fecha_recoleccion | date:'dd/MM/yyyy' }}</td>
                      <td>{{ p.peso_captado_kg | number:'1.0-0' }} kg</td>
                      <td>
                        <strong style="color:var(--clr-primary)">
                          {{ p.biochar_estimado_kg | number:'1.1-1' }} kg
                        </strong>
                      </td>
                      <td><span class="badge badge-gray">{{ p.unidad }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Lotes registrados -->
        <div class="card">
          <div class="card-title">Lotes de Producción ({{ lotes().length }})</div>
          @if (lotes().length === 0) {
            <div class="empty"><p>Sin lotes registrados aún</p></div>
          } @else {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID Lote</th>
                    <th>Recolección</th>
                    <th>Fecha Proceso</th>
                    <th>Temperatura</th>
                    <th>Tiempo</th>
                    <th>Biochar Obtenido</th>
                    <th>Eficiencia Real</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of lotes(); track l.id_lote) {
                    <tr>
                      <td><span class="badge badge-gray">#{{ l.id_lote }}</span></td>
                      <td>#{{ l.id_recoleccion }}</td>
                      <td>{{ l.fecha_proceso | date:'dd/MM/yyyy HH:mm' }}</td>
                      <td>{{ l.temperatura_proceso ?? '—' }} °C</td>
                      <td>{{ l.tiempo_proceso_min ?? '—' }} min</td>
                      <td><strong>{{ l.biochar_obtenido_kg | number:'1.1-1' }} kg</strong></td>
                      <td>
                        @if (l.eficiencia_real !== null) {
                          <div class="eff-chip"
                            [class.eff-good]="l.eficiencia_real! >= 28"
                            [class.eff-low]="l.eficiencia_real! < 25">
                            {{ l.eficiencia_real | number:'1.1-1' }}%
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
      }
    </div>

    <!-- MODAL -->
    @if (modalAbierto()) {
      <div class="modal-overlay" (click)="cerrarModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h2>Registrar Lote de Biochar</h2>
          <form [formGroup]="form" (ngSubmit)="guardar()">
            <div class="form-group">
              <label>Recolección *</label>
              <select class="form-control" formControlName="id_recoleccion">
                <option value="">— Selecciona —</option>
                @for (r of recolecciones(); track r.id_recoleccion) {
                  <option [value]="r.id_recoleccion">
                    #{{ r.id_recoleccion }} — {{ r.peso_captado_kg }} kg
                    ({{ r.fecha_recoleccion | date:'dd/MM/yy' }})
                  </option>
                }
              </select>
              @if (form.get('id_recoleccion')?.invalid && form.get('id_recoleccion')?.touched) {
                <div class="form-error">Requerido</div>
              }
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label>Temperatura (°C) *</label>
                <input class="form-control" type="number" formControlName="temperatura_proceso">
                @if (form.get('temperatura_proceso')?.invalid && form.get('temperatura_proceso')?.touched) {
                  <div class="form-error">Entre 1 y 1200 °C</div>
                }
              </div>
              <div class="form-group">
                <label>Tiempo proceso (min) *</label>
                <input class="form-control" type="number" formControlName="tiempo_proceso_min">
                @if (form.get('tiempo_proceso_min')?.invalid && form.get('tiempo_proceso_min')?.touched) {
                  <div class="form-error">Mayor a 0</div>
                }
              </div>
            </div>
            <div class="form-group">
              <label>Biochar obtenido (kg) *</label>
              <input class="form-control" type="number" step="0.01" formControlName="biochar_obtenido_kg">
              @if (form.get('biochar_obtenido_kg')?.invalid && form.get('biochar_obtenido_kg')?.touched) {
                <div class="form-error">Mayor a 0</div>
              }
            </div>
            <div class="form-group">
              <label>Eficiencia real (%) <small style="color:var(--clr-muted)">— se calcula automáticamente si se omite</small></label>
              <input class="form-control" type="number" step="0.01" formControlName="eficiencia_real">
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="cerrarModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || guardando()">
                {{ guardando() ? 'Guardando...' : 'Registrar Lote' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .eff-chip {
      display:inline-flex; padding:2px 10px; border-radius:99px;
      font-size:12px; font-weight:700;
      background:#f1f5f9; color:var(--clr-muted);
    }
    .eff-good { background:#dcfce7; color:#15803d; }
    .eff-low  { background:#fee2e2; color:#b91c1c; }
  `]
})
export class BiocharComponent implements OnInit {
  private svc            = inject(BiocharService);
  private recoleccionesSvc = inject(RecoleccionesService);
  private toast          = inject(ToastService);
  private fb             = inject(FormBuilder);

  lotes         = signal<Lote[]>([]);
  recolecciones = signal<Recoleccion[]>([]);
  proyeccion    = signal<ProyeccionRow[]>([]);
  loading       = signal(true);
  modalAbierto  = signal(false);
  guardando     = signal(false);

  form = this.fb.group({
    id_recoleccion:     [null,  Validators.required],
    temperatura_proceso: [450,  [Validators.required, Validators.min(1), Validators.max(1200)]],
    tiempo_proceso_min: [120,  [Validators.required, Validators.min(1)]],
    biochar_obtenido_kg:[null,  [Validators.required, Validators.min(0.01)]],
    eficiencia_real:    [null as number | null],
  });

  ngOnInit() { this.cargar(); }

  cargar() {
    this.svc.getLotes().subscribe(l => { this.lotes.set(l); this.loading.set(false); });
    this.recoleccionesSvc.getAll().subscribe(r => this.recolecciones.set(r));
    this.svc.getProyeccion().subscribe(p => this.proyeccion.set(p));
  }

  abrirModal()  { this.modalAbierto.set(true); }
  cerrarModal() { this.modalAbierto.set(false); this.form.reset({ temperatura_proceso: 450, tiempo_proceso_min: 120 }); }

  guardar() {
    if (this.form.invalid) return;
    this.guardando.set(true);
    const v = this.form.value;
    const payload: LoteCreate = {
      id_recoleccion:     +v.id_recoleccion!,
      temperatura_proceso: +v.temperatura_proceso!,
      tiempo_proceso_min:  +v.tiempo_proceso_min!,
      biochar_obtenido_kg: +v.biochar_obtenido_kg!,
      ...(v.eficiencia_real != null && { eficiencia_real: +v.eficiencia_real }),
    };
    this.svc.createLote(payload).subscribe({
      next: () => {
        this.toast.success('Lote registrado');
        this.cerrarModal();
        this.cargar();
        this.guardando.set(false);
      },
      error: () => this.guardando.set(false)
    });
  }
}
