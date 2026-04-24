import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Unidad, UnidadCreate, EstadoUnidad } from '../models';

@Injectable({ providedIn: 'root' })
export class UnidadesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/unidades`;

  getAll(): Observable<Unidad[]> {
    return this.http.get<Unidad[]>(this.base);
  }

  create(data: UnidadCreate): Observable<Unidad> {
    return this.http.post<Unidad>(this.base, data);
  }

  cambiarEstado(id: number, estado: EstadoUnidad): Observable<Unidad> {
    return this.http.patch<Unidad>(`${this.base}/${id}/estado`, { estado });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
