import { Component, ChangeDetectionStrategy, signal, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cinta-oro"></div>
    <header class="barra">
      <div class="contenedor barra-int">
        <a class="marca" [routerLink]="inicio()">
          <img class="escudo" src="/logo-oaxaca.png" alt="Gobierno del Estado de Oaxaca" />
          <span class="marca-txt">
            <span class="marca-1">Registro Civil</span>
            <span class="marca-2">Gobierno del Estado de Oaxaca</span>
          </span>
        </a>
        <nav class="nav">
          <a routerLink="/inicio" routerLinkActive="activo">Inicio</a>
          @if (!auth.tieneRol('curp')) {
            <a routerLink="/tickets" routerLinkActive="activo">Oficios</a>
          }
          <a routerLink="/curp" routerLinkActive="activo">CURP</a>
          @if (auth.tieneRol('admin')) {
            <a routerLink="/entrega" routerLinkActive="activo">Entrega</a>
            <div class="menu-admin">
              <button type="button" (click)="toggleAdmin($event)" [class.activo]="adminMenu()">
                Administración <span class="flecha">▾</span>
              </button>
              @if (adminMenu()) {
                <div class="menu-pop">
                  <a routerLink="/oficialias" routerLinkActive="activo" (click)="adminMenu.set(false)">Oficialías</a>
                  <a routerLink="/usuarios" routerLinkActive="activo" (click)="adminMenu.set(false)">Usuarios</a>
                  <a routerLink="/auditoria" routerLinkActive="activo" (click)="adminMenu.set(false)">Auditoría</a>
                </div>
              }
            </div>
          }
        </nav>
        <div class="usuario">
          <a class="usuario-info" routerLink="/mi-cuenta" title="Mi cuenta">
            <span class="negrita pequeno">{{ auth.usuario()?.nombre }}</span>
            <span class="silencio pequeno">{{ rolEtiqueta() }}</span>
          </a>
          <button class="btn btn-neutro btn-sm" (click)="salir()">Salir</button>
        </div>
      </div>
    </header>

    <main class="contenedor contenido">
      <router-outlet />
    </main>
  `,
  styles: `
    .cinta-oro { height: 4px; background: linear-gradient(90deg, var(--dorado) 0%, var(--dorado-claro) 50%, var(--dorado) 100%); }
    .barra { background: var(--guinda); color: #fff; box-shadow: var(--sombra); position: sticky; top: 0; z-index: 10; }
    .barra-int { display: flex; align-items: center; gap: 1.5rem; height: 64px; }
    .marca { display: flex; align-items: center; gap: 0.7rem; color: #fff; }
    .marca:hover { text-decoration: none; }
    .escudo {
      width: 42px; height: 42px; border-radius: 50%; flex: none;
      background: #fff; object-fit: cover; display: block;
      box-shadow: 0 1px 4px rgba(0,0,0,0.25);
    }
    .marca-txt { display: flex; flex-direction: column; line-height: 1.1; }
    .marca-1 { font-weight: 700; font-size: 1.02rem; letter-spacing: 0.01em; }
    .marca-2 { font-size: 0.72rem; color: var(--dorado-claro); font-weight: 500; letter-spacing: 0.02em; }
    .nav { display: flex; gap: 0.25rem; margin-left: 0.75rem; align-items: center; }
    .nav a { color: #efd9df; padding: 0.4rem 0.75rem; border-radius: var(--radio-sm); font-weight: 500; }
    .nav a:hover { color: #fff; background: rgba(255,255,255,0.10); text-decoration: none; }
    .nav a.activo { color: #fff; background: rgba(255,255,255,0.16); box-shadow: inset 0 -2px 0 var(--dorado); }
    .menu-admin { position: relative; }
    .menu-admin > button {
      color: #efd9df; background: none; border: none; font: inherit; font-weight: 500;
      padding: 0.4rem 0.75rem; border-radius: var(--radio-sm); cursor: pointer; display: inline-flex; align-items: center; gap: 0.3rem;
    }
    .menu-admin > button:hover, .menu-admin > button.activo { color: #fff; background: rgba(255,255,255,0.10); }
    .flecha { font-size: 0.8rem; }
    .menu-pop {
      position: absolute; top: calc(100% + 6px); right: 0; background: #fff;
      border-radius: var(--radio-sm); box-shadow: var(--sombra-fuerte);
      padding: 0.35rem; min-width: 180px; display: flex; flex-direction: column; z-index: 20;
    }
    .menu-pop a { color: var(--tinta); padding: 0.55rem 0.7rem; border-radius: var(--radio-sm); font-weight: 500; }
    .menu-pop a:hover { background: var(--guinda-050, #faf3f5); color: var(--guinda); text-decoration: none; }
    .menu-pop a.activo { background: var(--guinda-050, #faf3f5); color: var(--guinda); }
    .usuario { margin-left: auto; display: flex; align-items: center; gap: 0.85rem; }
    .usuario-info { display: flex; flex-direction: column; line-height: 1.15; text-align: right; color: inherit; }
    .usuario-info:hover { text-decoration: none; opacity: 0.85; }
    .usuario-info .silencio { color: #e0c6ce; }
    .contenido { padding-top: 1.75rem; padding-bottom: 3rem; }
    @media (max-width: 720px) {
      .marca-txt { display: none; }
      .usuario-info { display: none; }
    }
  `,
})
export class Shell {
  protected adminMenu = signal(false);

  constructor(
    protected auth: AuthService,
    private router: Router,
  ) {}

  inicio(): string {
    return this.auth.tieneRol('curp') ? '/curp' : '/inicio';
  }

  rolEtiqueta(): string {
    const r = this.auth.usuario()?.rol;
    return r === 'admin' ? 'Administrador' : r === 'curp' ? 'CURP' : 'Oficialía';
  }

  toggleAdmin(ev: Event): void {
    ev.stopPropagation();
    this.adminMenu.update((v) => !v);
  }

  @HostListener('document:click')
  cerrarAdmin(): void {
    if (this.adminMenu()) this.adminMenu.set(false);
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
