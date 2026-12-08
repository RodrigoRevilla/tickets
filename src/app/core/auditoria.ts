import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEnvelope, Eliminacion, Paginado } from './models';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly API = '/api/v1';

  constructor(private http: HttpClient) {}

  eliminaciones(q: string, pagina: number, porPagina = 20): Observable<ApiEnvelope<Paginado<Eliminacion>>> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    params = params.set('pagina', String(pagina));
    params = params.set('porPagina', String(porPagina));
    return this.http.get<ApiEnvelope<Paginado<Eliminacion>>>(`${this.API}/eliminaciones`, { params });
  }
}