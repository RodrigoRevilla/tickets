import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEnvelope, Oficialia } from './models';

@Injectable({ providedIn: 'root' })
export class OficialiasService {
  private readonly API = '/api/v1';

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiEnvelope<Oficialia[]>> {
    return this.http.get<ApiEnvelope<Oficialia[]>>(`${this.API}/oficialias`);
  }

  crear(nombre: string): Observable<ApiEnvelope<Oficialia>> {
    return this.http.post<ApiEnvelope<Oficialia>>(`${this.API}/oficialias`, { nombre });
  }
}