import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { RespuestaVRP, ConfirmarRutas, RutaHistorial } from '../models';

@Injectable({ providedIn: 'root' })
export class RutasService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/rutas`;

  optimizar(): Observable<RespuestaVRP> {
    return this.http.get<RespuestaVRP>(`${this.base}/optimizar`);
  }

  confirmar(data: ConfirmarRutas): Observable<{ mensaje: string; ids_ruta: number[] }> {
    return this.http.post<{ mensaje: string; ids_ruta: number[] }>(`${this.base}/confirmar`, data);
  }

  historial(): Observable<RutaHistorial[]> {
    return this.http.get<RutaHistorial[]>(`${this.base}/historial`);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
