import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Lote, LoteCreate, ReporteOperativo, ProyeccionRow } from '../models';

@Injectable({ providedIn: 'root' })
export class BiocharService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/biochar`;

  getLotes(): Observable<Lote[]> {
    return this.http.get<Lote[]>(`${this.base}/lotes`);
  }

  createLote(data: LoteCreate): Observable<Lote> {
    return this.http.post<Lote>(`${this.base}/lotes`, data);
  }

  getReporte(): Observable<ReporteOperativo> {
    return this.http.get<ReporteOperativo>(`${environment.apiUrl}/reportes/operativo`);
  }

  getProyeccion(): Observable<ProyeccionRow[]> {
    return this.http.get<ProyeccionRow[]>(`${environment.apiUrl}/reportes/proyeccion-biochar`);
  }
}
