import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <div class="contenedor barra-int">
        <a class="marca" routerLink="/tickets">
          <span class="escudo">RC</span>
          <span class="marca-txt">Control de Tickets</span>
        </a>
        <nav class="nav">
          <a routerLink="/tickets" routerLinkActive="activo"
             [routerLinkActiveOptions]="{ exact: true }">Tickets</a>
          <a routerLink="/tickets/nuevo" routerLinkActive="activo">Nuevo</a>
          @if (auth.tieneRol('admin')) {
            <a routerLink="/oficialias" routerLinkActive="activo">Oficialías</a>
            <a routerLink="/usuarios" routerLinkActive="activo">Usuarios</a>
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
    .barra { background: var(--azul-900); color: #fff; box-shadow: var(--sombra); position: sticky; top: 0; z-index: 10; }
    .barra-int { display: flex; align-items: center; gap: 1.5rem; height: 60px; }
    .marca { display: flex; align-items: center; gap: 0.6rem; color: #fff; }
    .marca:hover { text-decoration: none; }
    .escudo { width: 34px; height: 34px; border-radius: 8px; background: var(--azul-600); display: grid; place-items: center; font-weight: 800; font-size: 0.85rem; }
    .marca-txt { font-weight: 600; }
    .nav { display: flex; gap: 0.25rem; margin-left: 0.5rem; }
    .nav a { color: #cfe0ef; padding: 0.4rem 0.75rem; border-radius: var(--radio-sm); font-weight: 500; }
    .nav a:hover { color: #fff; background: rgba(255,255,255,0.08); text-decoration: none; }
    .nav a.activo { color: #fff; background: rgba(255,255,255,0.14); }
    .usuario { margin-left: auto; display: flex; align-items: center; gap: 0.85rem; }
    .usuario-info { display: flex; flex-direction: column; line-height: 1.15; text-align: right; color: inherit; }
    .usuario-info:hover { text-decoration: none; opacity: 0.85; }
    .usuario-info .silencio { color: #a9c2d8; }
    .contenido { padding-top: 1.75rem; padding-bottom: 3rem; }
    @media (max-width: 620px) {
      .marca-txt { display: none; }
      .usuario-info { display: none; }
    }
  `,
})
export class Shell {
  constructor(
    protected auth: AuthService,
    private router: Router,
  ) {}

  rolEtiqueta(): string {
    return this.auth.usuario()?.rol === 'admin' ? 'Administrador' : 'Oficialía';
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}