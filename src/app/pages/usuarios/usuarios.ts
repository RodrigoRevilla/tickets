import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UsuariosService } from '../../core/usuarios';
import { AuthService } from '../../core/auth';
import { Usuario, Rol, Oficialia } from '../../core/models';
import { OficialiasService } from '../../core/oficialias';

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fila-entre" style="margin-bottom:1.25rem">
      <div>
        <h2 style="margin-bottom:0.15rem">Usuarios</h2>
        <p class="silencio pequeno" style="margin:0">Alta y administración de accesos.</p>
      </div>
      <button class="btn btn-primario" (click)="abrirAlta()">+ Nuevo usuario</button>
    </div>

    @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

    @if (passwordGenerada(); as pg) {
      <div class="card" style="margin-bottom:1.25rem; border-color:#c6e6d1">
        <div class="card-cuerpo">
          <div class="fila-entre">
            <div>
              <p class="negrita" style="margin:0">Contraseña generada para {{ pg.usuario }}</p>
              <p class="silencio pequeno" style="margin:0.15rem 0 0">Entrégala al usuario. La deberá cambiar al entrar. No se volverá a mostrar.</p>
            </div>
            <code class="clave">{{ pg.clave }}</code>
          </div>
        </div>
      </div>
    }

    @if (mostrarAlta()) {
      <div class="card" style="margin-bottom:1.25rem">
        <div class="card-titulo"><h4 style="margin:0">Nuevo usuario</h4></div>
        <div class="card-cuerpo alta">
          <div class="campo" style="margin:0">
            <label for="nusuario">Usuario (acceso)</label>
            <input id="nusuario" class="input" [ngModel]="nUsuario()" (ngModelChange)="nUsuario.set($event)" [disabled]="creando()" />
          </div>
          @if (nRol() !== 'oficialia') {
            <div class="campo" style="margin:0">
              <label for="nnombre">Nombre completo</label>
              <input id="nnombre" class="input" [ngModel]="nNombre()" (ngModelChange)="nNombre.set($event)" [disabled]="creando()" />
            </div>
          }
          <div class="campo" style="margin:0; min-width:160px">
            <label for="nrol">Rol</label>
            <select id="nrol" class="select" [ngModel]="nRol()" (ngModelChange)="onRol($event)" [disabled]="creando()">
              <option value="oficialia">Oficialía</option>
              <option value="admin">Administrador</option>
              <option value="curp">CURP</option>
            </select>
          </div>
          @if (nRol() === 'oficialia') {
            <div class="campo" style="margin:0; min-width:320px; flex:1 1 320px">
              <label for="nofic">Oficial (según el padrón)</label>
              <select id="nofic" class="select" [ngModel]="nOficialiaId()" (ngModelChange)="onOficial($event)" [disabled]="creando()">
                <option [ngValue]="null">Selecciona al oficial…</option>
                @for (o of oficialesPadron(); track o.id) {
                  <option [ngValue]="o.id">{{ o.nombreOficial }} — {{ o.nombre }}</option>
                }
              </select>
              <span class="ayuda asignado" [class.oculto]="nOficialiaId() === null">
                @if (nOficialiaId() !== null) {
                  Se asignará automáticamente: <strong>{{ nNombre() }}</strong> · {{ oficialiaSelNombre() }}
                } @else { &nbsp; }
              </span>
            </div>
          }
        </div>
        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <span class="silencio pequeno">Se generará una contraseña temporal automáticamente.</span>
          <div class="fila" style="gap:0.5rem">
            <button class="btn btn-neutro" (click)="cancelarAlta()" [disabled]="creando()">Cancelar</button>
            <button class="btn btn-primario" (click)="crear()" [disabled]="creando() || !puedeCrear()">
              @if (creando()) { <span class="spinner"></span> Creando… }
              @else { Crear usuario }
            </button>
          </div>
        </div>
      </div>
    }

    <div class="card">
      @if (cargando()) {
        <div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div>
      } @else if (usuarios().length === 0) {
        <div class="vacio">No hay usuarios registrados.</div>
      } @else {
        <table class="tabla">
          <thead>
            <tr><th>Usuario</th><th>Nombre</th><th style="width:130px">Rol</th><th style="width:180px">Oficialía</th><th style="width:120px">Estado</th><th style="width:220px"></th></tr>
          </thead>
          <tbody>
            @for (u of usuarios(); track u.id) {
              <tr style="cursor:default">
                <td class="mono negrita">{{ u.usuario }}</td>
                <td>{{ u.nombre }}</td>
                <td><span class="badge" [class.badge-abierto]="u.rol === 'admin'" [class.badge-cerrado]="u.rol !== 'admin'">{{ u.rol === 'admin' ? 'Administrador' : u.rol === 'curp' ? 'CURP' : 'Oficialía' }}</span></td>
                <td class="pequeno">{{ u.rol === 'admin' ? '—' : (u.oficialiaNombre || 'Sin asignar') }}</td>
                <td>
                  @if (u.activo) { <span class="badge badge-resuelto">Activo</span> }
                  @else { <span class="badge badge-cerrado">Inactivo</span> }
                </td>
                <td>
                  <div class="fila" style="gap:0.4rem">
                    <button class="btn btn-neutro btn-sm" (click)="resetear(u)" [disabled]="ocupado()">Resetear</button>
                    @if (u.id !== auth.usuario()?.id) {
                      @if (u.activo) {
                        <button class="btn btn-neutro btn-sm" (click)="activar(u, false)" [disabled]="ocupado()">Desactivar</button>
                      } @else {
                        <button class="btn btn-neutro btn-sm" (click)="activar(u, true)" [disabled]="ocupado()">Activar</button>
                      }
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .alta { display: flex; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
    .alta .campo { flex: 1 1 200px; }
    .asignado { display: block; margin-top: 0.3rem; min-height: 2.4em; line-height: 1.2; }
    .asignado.oculto { visibility: hidden; }
    .clave { font-family: 'Consolas', ui-monospace, monospace; font-size: 1.05rem; font-weight: 700; background: var(--gris-100); border: var(--linea); padding: 0.4rem 0.8rem; border-radius: var(--radio-sm); letter-spacing: 0.05em; }
  `,
})
export class Usuarios implements OnInit {
  protected usuarios = signal<Usuario[]>([]);
  protected cargando = signal(true);
  protected error = signal('');
  protected ocupado = signal(false);

  protected mostrarAlta = signal(false);
  protected nUsuario = signal('');
  protected nNombre = signal('');
  protected nRol = signal<Rol>('oficialia');
  protected nOficialiaId = signal<number | null>(null);
  protected creando = signal(false);
  protected oficialias = signal<Oficialia[]>([]);

  protected passwordGenerada = signal<{ usuario: string; clave: string } | null>(null);

  constructor(
    protected auth: AuthService,
    private usuariosSrv: UsuariosService,
    private oficialiasSrv: OficialiasService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
    this.oficialiasSrv.listar().subscribe({
      next: (resp) => {
        if (resp.ok && resp.data) this.oficialias.set(resp.data);
        this.cdr.detectChanges();
      },
    });
  }

  puedeCrear(): boolean {
    if (this.nUsuario().trim().length === 0) return false;
    if (this.nRol() === 'oficialia') return this.nOficialiaId() !== null;
    return this.nNombre().trim().length > 0;
  }

  onOficial(id: number | null): void {
    this.nOficialiaId.set(id);
    const o = this.oficialias().find((x) => x.id === id);
    const nombre = o?.nombreOficial ?? '';
    this.nNombre.set(nombre);
    this.nUsuario.set(this.sugerirLogin(nombre));
  }

  private sugerirLogin(nombre: string): string {
    const limpio = (nombre || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ñ/gi, 'n')
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
    if (!limpio) return '';
    const t = limpio.split(' ');
    const primerNombre = t[0];
    let primerApellido = '';
    if (t.length >= 3) primerApellido = t[t.length - 2];
    else if (t.length === 2) primerApellido = t[1];
    return primerApellido ? `${primerNombre}.${primerApellido}` : primerNombre;
  }

  oficialesPadron(): Oficialia[] {
    return this.oficialias().filter((o) => o.nombreOficial && o.activo);
  }

  oficialiaSelNombre(): string {
    return this.oficialias().find((o) => o.id === this.nOficialiaId())?.nombre ?? '';
  }

  onRol(r: Rol): void {
    this.nRol.set(r);
    this.nNombre.set('');
    this.nOficialiaId.set(null);
  }

  abrirAlta(): void {
    this.mostrarAlta.set(true);
    this.passwordGenerada.set(null);
  }

  cancelarAlta(): void {
    this.mostrarAlta.set(false);
    this.nUsuario.set('');
    this.nNombre.set('');
    this.nRol.set('oficialia');
    this.nOficialiaId.set(null);
  }

  private cargar(): void {
    this.cargando.set(true);
    this.usuariosSrv.listar().subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) this.usuarios.set(resp.data);
        else this.error.set(resp.error?.message ?? 'No se pudieron cargar los usuarios.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  crear(): void {
    if (!this.puedeCrear() || this.creando()) return;
    this.creando.set(true);
    this.error.set('');
    const ofic = this.nRol() === 'oficialia' ? this.nOficialiaId() : null;
    this.usuariosSrv.crear(this.nUsuario().trim(), this.nNombre().trim(), this.nRol(), ofic).subscribe({
      next: (resp) => {
        this.creando.set(false);
        if (resp.ok && resp.data) {
          this.passwordGenerada.set({ usuario: resp.data.usuario.usuario, clave: resp.data.passwordGenerada });
          this.cancelarAlta();
          this.cargar();
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo crear el usuario.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.creando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  resetear(u: Usuario): void {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set('');
    this.usuariosSrv.resetearPassword(u.id).subscribe({
      next: (resp) => {
        this.ocupado.set(false);
        if (resp.ok && resp.data) {
          this.passwordGenerada.set({ usuario: u.usuario, clave: resp.data.passwordGenerada });
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo resetear la contraseña.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.ocupado.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  activar(u: Usuario, activo: boolean): void {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set('');
    this.usuariosSrv.cambiarActivo(u.id, activo).subscribe({
      next: (resp) => {
        this.ocupado.set(false);
        if (resp.ok) this.cargar();
        else this.error.set(resp.error?.message ?? 'No se pudo actualizar el usuario.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.ocupado.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }
}