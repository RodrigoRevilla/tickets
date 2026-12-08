import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEnvelope, Ticket, TicketDetalle, Paginado } from './models';

@Injectable({ providedIn: 'root' })
export class CurpService {
  private readonly API = '/api/v1';

  constructor(private http: HttpClient) {}

  listar(q: string, pagina: number, porPagina = 20): Observable<ApiEnvelope<Paginado<Ticket>>> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    params = params.set('pagina', String(pagina));
    params = params.set('porPagina', String(porPagina));
    return this.http.get<ApiEnvelope<Paginado<Ticket>>>(`${this.API}/curp`, { params });
  }

  detalle(id: number): Observable<ApiEnvelope<TicketDetalle>> {
    return this.http.get<ApiEnvelope<TicketDetalle>>(`${this.API}/curp/${id}`);
  }

  crear(datos: { tipoId: number; curp: string; archivos: File[] }): Observable<ApiEnvelope<Ticket>> {
    const form = new FormData();
    form.append('tipoId', String(datos.tipoId));
    form.append('curp', datos.curp);
    for (const f of datos.archivos) form.append('archivos', f, f.name);
    return this.http.post<ApiEnvelope<Ticket>>(`${this.API}/curp`, form);
  }

  urlArchivo(id: number, archivoId: number): string {
    return `${this.API}/curp/${id}/archivos/${archivoId}`;
  }

  descargar(id: number, archivoId: number): Observable<Blob> {
    return this.http.get(this.urlArchivo(id, archivoId), { responseType: 'blob' });
  }

  eliminar(id: number, folioConfirmacion: string, motivo: string): Observable<ApiEnvelope<unknown>> {
    return this.http.request<ApiEnvelope<unknown>>('delete', `${this.API}/curp/${id}`, {
      body: { folioConfirmacion, motivo },
    });
  }
}