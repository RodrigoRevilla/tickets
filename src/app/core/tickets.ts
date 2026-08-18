import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ApiEnvelope,
  Ticket,
  TicketDetalle,
  TipoTramite,
  Paginado,
  FiltrosTicket,
  EstadoTicket,
} from './models';

@Injectable({ providedIn: 'root' })
export class TicketsService {
  private readonly API = '/api/v1';

  constructor(private http: HttpClient) {}

  tipos(): Observable<ApiEnvelope<TipoTramite[]>> {
    return this.http.get<ApiEnvelope<TipoTramite[]>>(`${this.API}/tipos`);
  }

  listar(filtros: FiltrosTicket): Observable<ApiEnvelope<Paginado<Ticket>>> {
    let params = new HttpParams();
    if (filtros.q) params = params.set('q', filtros.q);
    if (filtros.tipoId) params = params.set('tipoId', String(filtros.tipoId));
    if (filtros.estado) params = params.set('estado', filtros.estado);
    if (filtros.oficialiaId) params = params.set('oficialiaId', String(filtros.oficialiaId));
    params = params.set('pagina', String(filtros.pagina ?? 1));
    params = params.set('porPagina', String(filtros.porPagina ?? 20));
    return this.http.get<ApiEnvelope<Paginado<Ticket>>>(`${this.API}/tickets`, { params });
  }

  detalle(id: number): Observable<ApiEnvelope<TicketDetalle>> {
    return this.http.get<ApiEnvelope<TicketDetalle>>(`${this.API}/tickets/${id}`);
  }

  editar(id: number, asunto: string, descripcion: string): Observable<ApiEnvelope<Ticket>> {
    return this.http.patch<ApiEnvelope<Ticket>>(`${this.API}/tickets/${id}`, { asunto, descripcion });
  }

  reemplazarArchivo(id: number, archivoId: number, archivo: File): Observable<ApiEnvelope<unknown>> {
    const form = new FormData();
    form.append('archivo', archivo, archivo.name);
    return this.http.put<ApiEnvelope<unknown>>(`${this.API}/tickets/${id}/archivos/${archivoId}`, form);
  }

  crear(datos: {
    tipoId: number;
    asunto: string;
    descripcion: string;
    archivos: File[];
  }): Observable<ApiEnvelope<Ticket>> {
    const form = new FormData();
    form.append('tipoId', String(datos.tipoId));
    form.append('asunto', datos.asunto);
    form.append('descripcion', datos.descripcion);
    for (const f of datos.archivos) {
      form.append('archivos', f, f.name);
    }
    return this.http.post<ApiEnvelope<Ticket>>(`${this.API}/tickets`, form);
  }

  cambiarEstado(id: number, estado: EstadoTicket, nota: string): Observable<ApiEnvelope<Ticket>> {
    return this.http.patch<ApiEnvelope<Ticket>>(`${this.API}/tickets/${id}/estado`, {
      estado,
      nota,
    });
  }

  agregarArchivos(id: number, archivos: File[]): Observable<ApiEnvelope<Ticket>> {
    const form = new FormData();
    for (const f of archivos) {
      form.append('archivos', f, f.name);
    }
    return this.http.post<ApiEnvelope<Ticket>>(`${this.API}/tickets/${id}/archivos`, form);
  }

  urlArchivo(ticketId: number, archivoId: number): string {
    return `${this.API}/tickets/${ticketId}/archivos/${archivoId}`;
  }

  descargar(ticketId: number, archivoId: number): Observable<Blob> {
    return this.http.get(this.urlArchivo(ticketId, archivoId), { responseType: 'blob' });
  }
}