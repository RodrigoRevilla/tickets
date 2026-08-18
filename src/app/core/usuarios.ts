import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEnvelope, Usuario, UsuarioNuevo, PasswordGenerada, Rol } from './models';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly API = '/api/v1';

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiEnvelope<Usuario[]>> {
    return this.http.get<ApiEnvelope<Usuario[]>>(`${this.API}/usuarios`);
  }

  crear(usuario: string, nombre: string, rol: Rol, oficialiaId: number | null): Observable<ApiEnvelope<UsuarioNuevo>> {
    return this.http.post<ApiEnvelope<UsuarioNuevo>>(`${this.API}/usuarios`, { usuario, nombre, rol, oficialiaId });
  }

  resetearPassword(id: number): Observable<ApiEnvelope<PasswordGenerada>> {
    return this.http.patch<ApiEnvelope<PasswordGenerada>>(`${this.API}/usuarios/${id}/password`, {});
  }

  cambiarActivo(id: number, activo: boolean): Observable<ApiEnvelope<Usuario>> {
    return this.http.patch<ApiEnvelope<Usuario>>(`${this.API}/usuarios/${id}/activo`, { activo });
  }

  cambiarMiPassword(actual: string, nueva: string): Observable<ApiEnvelope<unknown>> {
    return this.http.patch<ApiEnvelope<unknown>>(`${this.API}/yo/password`, { actual, nueva });
  }
}