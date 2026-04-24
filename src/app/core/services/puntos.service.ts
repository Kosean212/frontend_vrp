import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Punto, PuntoCreate } from '../models';

@Injectable({ providedIn: 'root' })
export class PuntosService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/puntos`;

  getAll(tipo?: string): Observable<Punto[]> {
    let params = new HttpParams();
    if (tipo) params = params.set('tipo', tipo);
    return this.http.get<Punto[]>(this.base, { params });
  }

  getById(id: number): Observable<Punto> {
    return this.http.get<Punto>(`${this.base}/${id}`);
  }

  create(data: PuntoCreate): Observable<Punto> {
    return this.http.post<Punto>(this.base, data);
  }

  update(id: number, data: PuntoCreate): Observable<Punto> {
    return this.http.put<Punto>(`${this.base}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  seed(cantidad = 20): Observable<{ mensaje: string; total: number }> {
    return this.http.post<{ mensaje: string; total: number }>(
      `${this.base}/seed/generar`, null, { params: { cantidad } }
    );
  }

  limpiar(): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.base}/seed/limpiar`);
  }
}
