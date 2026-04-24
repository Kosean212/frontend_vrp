import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Recoleccion, RecoleccionCreate } from '../models';

@Injectable({ providedIn: 'root' })
export class RecoleccionesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/recolecciones`;

  getAll(): Observable<Recoleccion[]> {
    return this.http.get<Recoleccion[]>(this.base);
  }

  getById(id: number): Observable<Recoleccion> {
    return this.http.get<Recoleccion>(`${this.base}/${id}`);
  }

  create(data: RecoleccionCreate): Observable<Recoleccion> {
    return this.http.post<Recoleccion>(this.base, data);
  }
}
