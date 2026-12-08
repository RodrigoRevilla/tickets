import { Component, ChangeDetectionStrategy } from '@angular/core';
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
        <a class="marca" [routerLink]="auth.tieneRol('curp') ? '/curp' : '/tickets'">
          <img class="escudo" src="/logo-oaxaca.png" alt="Gobierno del Estado de Oaxaca" />
          <span class="marca-txt">
            <span class="marca-1">Registro Civil</span>
            <span class="marca-2">Gobierno del Estado de Oaxaca</span>
          </span>
        </a>
        <nav class="nav">
          @if (!auth.tieneRol('curp')) {
            <a routerLink="/tickets" routerLinkActive="activo"
               [routerLinkActiveOptions]="{ exact: true }">Tickets</a>
            <a routerLink="/tickets/nuevo" routerLinkActive="activo">Nuevo</a>
            <a routerLink="/atendidos" routerLinkActive="activo">Atendidos</a>
          }
          <a routerLink="/curp" routerLinkActive="activo">CURP</a>
          @if (auth.tieneRol('admin')) {
            <a routerLink="/entrega" routerLinkActive="activo">Entrega</a>
            <a routerLink="/oficialias" routerLinkActive="activo">Oficialías</a>
            <a routerLink="/usuarios" routerLinkActive="activo">Usuarios</a>
            <a routerLink="/auditoria" routerLinkActive="activo">Auditoría</a>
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
    .nav { display: flex; gap: 0.25rem; margin-left: 0.75rem; }
    .nav a { color: #efd9df; padding: 0.4rem 0.75rem; border-radius: var(--radio-sm); font-weight: 500; }
    .nav a:hover { color: #fff; background: rgba(255,255,255,0.10); text-decoration: none; }
    .nav a.activo { color: #fff; background: rgba(255,255,255,0.16); box-shadow: inset 0 -2px 0 var(--dorado); }
    .usuario { margin-left: auto; display: flex; align-items: center; gap: 0.85rem; }
    .usuario-info { display: flex; flex-direction: column; line-height: 1.15; text-align: right; color: inherit; }
    .usuario-info:hover { text-decoration: none; opacity: 0.85; }
    .usuario-info .silencio { color: #e0c6ce; }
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
    const r = this.auth.usuario()?.rol;
    return r === 'admin' ? 'Administrador' : r === 'curp' ? 'CURP' : 'Oficialía';
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}