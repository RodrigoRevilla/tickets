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
  Comentario,
  GrupoEntrega,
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

  editar(id: number, cadena1: string, cadena2: string): Observable<ApiEnvelope<Ticket>> {
    return this.http.patch<ApiEnvelope<Ticket>>(`${this.API}/tickets/${id}`, { cadena1, cadena2 });
  }

  reemplazarArchivo(id: number, archivoId: number, archivo: File): Observable<ApiEnvelope<unknown>> {
    const form = new FormData();
    form.append('archivo', archivo, archivo.name);
    return this.http.put<ApiEnvelope<unknown>>(`${this.API}/tickets/${id}/archivos/${archivoId}`, form);
  }

  crear(datos: {
    tipoId: number;
    cadena1: string;
    cadena2: string;
    archivos: File[];
  }): Observable<ApiEnvelope<Ticket>> {
    const form = new FormData();
    form.append('tipoId', String(datos.tipoId));
    form.append('cadena1', datos.cadena1);
    form.append('cadena2', datos.cadena2);
    for (const f of datos.archivos) {
      form.append('archivos', f, f.name);
    }
    return this.http.post<ApiEnvelope<Ticket>>(`${this.API}/tickets`, form);
  }

  asignar(id: number, asignadoA: number | null): Observable<ApiEnvelope<Ticket>> {
    return this.http.patch<ApiEnvelope<Ticket>>(`${this.API}/tickets/${id}/asignacion`, { asignadoA });
  }

  comentarios(id: number): Observable<ApiEnvelope<Comentario[]>> {
    return this.http.get<ApiEnvelope<Comentario[]>>(`${this.API}/tickets/${id}/comentarios`);
  }

  comentar(id: number, cuerpo: string): Observable<ApiEnvelope<Comentario[]>> {
    return this.http.post<ApiEnvelope<Comentario[]>>(`${this.API}/tickets/${id}/comentarios`, { cuerpo });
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

  eliminar(id: number, folioConfirmacion: string, motivo: string): Observable<ApiEnvelope<unknown>> {
    return this.http.request<ApiEnvelope<unknown>>('delete', `${this.API}/tickets/${id}`, {
      body: { folioConfirmacion, motivo },
    });
  }

  entregaPendientes(q: string, oficialiaId: number | null): Observable<ApiEnvelope<GrupoEntrega[]>> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (oficialiaId) params = params.set('oficialiaId', String(oficialiaId));
    return this.http.get<ApiEnvelope<GrupoEntrega[]>>(`${this.API}/entrega/pendientes`, { params });
  }

  entregaRecibidos(q: string, oficialiaId: number | null): Observable<ApiEnvelope<Ticket[]>> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (oficialiaId) params = params.set('oficialiaId', String(oficialiaId));
    return this.http.get<ApiEnvelope<Ticket[]>>(`${this.API}/entrega/recibidos`, { params });
  }

  entregaRecibir(ids: number[]): Observable<ApiEnvelope<{ recibidos: number }>> {
    return this.http.post<ApiEnvelope<{ recibidos: number }>>(`${this.API}/entrega/recibir`, { ids });
  }

  entregaDeshacer(id: number): Observable<ApiEnvelope<{ ok: boolean }>> {
    return this.http.post<ApiEnvelope<{ ok: boolean }>>(`${this.API}/entrega/${id}/deshacer`, {});
  }
}