import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ApiEnvelope, LoginRespuesta, Usuario, Rol } from './models';

const TOKEN_KEY = 'rc_token';
const USER_KEY = 'rc_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = '/api/v1';

  private readonly _usuario = signal<Usuario | null>(this.leerUsuario());
  private readonly _token = signal<string | null>(sessionStorage.getItem(TOKEN_KEY));

  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._token() !== null);

  constructor(private http: HttpClient) {}

  login(usuario: string, password: string): Observable<ApiEnvelope<LoginRespuesta>> {
    return this.http
      .post<ApiEnvelope<LoginRespuesta>>(`${this.API}/auth/login`, { usuario, password })
      .pipe(
        tap((resp) => {
          if (resp.ok && resp.data) {
            sessionStorage.setItem(TOKEN_KEY, resp.data.token);
            sessionStorage.setItem(USER_KEY, JSON.stringify(resp.data.usuario));
            this._token.set(resp.data.token);
            this._usuario.set(resp.data.usuario);
          }
        }),
      );
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._usuario.set(null);
  }

  token(): string | null {
    return this._token();
  }

  tieneRol(...roles: Rol[]): boolean {
    const u = this._usuario();
    return u !== null && roles.includes(u.rol);
  }

  private leerUsuario(): Usuario | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }
}