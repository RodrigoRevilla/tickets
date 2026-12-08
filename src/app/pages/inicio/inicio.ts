import {
  Component,
  signal,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TicketsService } from '../../core/tickets';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bienvenida">
      <h2>Hola, {{ auth.usuario()?.nombre }}</h2>
      <p class="silencio">{{ saludo() }}</p>
    </div>

    @if (auth.tieneRol('curp')) {
      <a class="acceso grande" routerLink="/curp">
        <span class="acceso-ico">📄</span>
        <span>
          <span class="acceso-titulo">Trámites de CURP</span>
          <span class="acceso-sub">Registrar y consultar los trámites de CURP</span>
        </span>
        <span class="acceso-flecha">→</span>
      </a>
    } @else {
      <div class="tarjetas">
        <a class="tarjeta" routerLink="/tickets">
          <span class="t-num">{{ abiertos() }}</span>
          <span class="t-lbl">Oficios abiertos</span>
        </a>
        <a class="tarjeta" routerLink="/tickets">
          <span class="t-num correccion">{{ correccion() }}</span>
          <span class="t-lbl">En corrección</span>
        </a>
        @if (auth.tieneRol('admin')) {
          <a class="tarjeta" routerLink="/entrega">
            <span class="t-num pendiente">{{ pendientesEntrega() }}</span>
            <span class="t-lbl">Pendientes de entrega</span>
          </a>
        }
      </div>

      <div class="acciones">
        <a class="acceso" routerLink="/tickets/nuevo">
          <span class="acceso-ico">＋</span>
          <span>
            <span class="acceso-titulo">Nuevo trámite</span>
            <span class="acceso-sub">Registrar un oficio y adjuntar su documento</span>
          </span>
          <span class="acceso-flecha">→</span>
        </a>
        <a class="acceso" routerLink="/tickets">
          <span class="acceso-ico">🗂️</span>
          <span>
            <span class="acceso-titulo">Ver oficios</span>
            <span class="acceso-sub">Buscar y dar seguimiento a los trámites</span>
          </span>
          <span class="acceso-flecha">→</span>
        </a>
        @if (auth.tieneRol('admin')) {
          <a class="acceso" routerLink="/entrega">
            <span class="acceso-ico">✓</span>
            <span>
              <span class="acceso-titulo">Entrega presencial</span>
              <span class="acceso-sub">Recibir y palomear oficios por oficialía</span>
            </span>
            <span class="acceso-flecha">→</span>
          </a>
        }
      </div>
    }
  `,
  styles: `
    .bienvenida { margin-bottom: 1.5rem; }
    .bienvenida h2 { margin: 0 0 0.15rem; }
    .tarjetas { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .tarjeta {
      display: flex; flex-direction: column; gap: 0.25rem;
      background: #fff; border: var(--linea); border-left: 4px solid var(--guinda);
      border-radius: var(--radio); padding: 1.1rem 1.25rem; color: inherit;
      transition: transform 0.12s, box-shadow 0.12s;
    }
    .tarjeta:hover { text-decoration: none; transform: translateY(-2px); box-shadow: var(--sombra); }
    .t-num { font-size: 2.1rem; font-weight: 800; color: var(--guinda); line-height: 1; font-variant-numeric: tabular-nums; }
    .t-num.pendiente { color: #9a6400; }
    .t-num.correccion { color: #b4232a; }
    .t-lbl { font-size: 0.9rem; color: var(--gris-600, #5a5056); font-weight: 600; }
    .acciones { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }
    .acceso {
      display: flex; align-items: center; gap: 1rem;
      background: #fff; border: var(--linea); border-radius: var(--radio);
      padding: 1rem 1.2rem; color: inherit; transition: transform 0.12s, box-shadow 0.12s;
    }
    .acceso:hover { text-decoration: none; transform: translateY(-2px); box-shadow: var(--sombra); }
    .acceso.grande { background: linear-gradient(135deg, var(--guinda), var(--guinda-700, #4c0f28)); color: #fff; max-width: 520px; }
    .acceso-ico { font-size: 1.5rem; width: 46px; height: 46px; flex: none; display: grid; place-items: center; background: var(--guinda-050, #faf3f5); border-radius: 12px; }
    .acceso.grande .acceso-ico { background: rgba(255,255,255,0.18); }
    .acceso-titulo { display: block; font-weight: 700; font-size: 1.05rem; }
    .acceso-sub { display: block; font-size: 0.85rem; color: var(--gris-600, #5a5056); margin-top: 0.1rem; }
    .acceso.grande .acceso-sub { color: #f0dce2; }
    .acceso-flecha { margin-left: auto; font-size: 1.3rem; opacity: 0.7; flex: none; }
  `,
})
export class Inicio implements OnInit {
  protected abiertos = signal(0);
  protected correccion = signal(0);
  protected pendientesEntrega = signal(0);

  constructor(
    protected auth: AuthService,
    private ticketsSrv: TicketsService,
    private cdr: ChangeDetectorRef,
  ) {}

  saludo(): string {
    if (this.auth.tieneRol('curp')) return 'Accede a tus trámites de CURP.';
    if (this.auth.tieneRol('admin')) return 'Este es el resumen del día.';
    return 'Aquí está el resumen de tus trámites.';
  }

  ngOnInit(): void {
    if (this.auth.tieneRol('curp')) return;
    this.ticketsSrv.listar({ estado: 'abierto', porPagina: 1 }).subscribe({
      next: (r) => {
        if (r.ok && r.data) this.abiertos.set(r.data.total);
        this.cdr.detectChanges();
      },
    });
    this.ticketsSrv.listar({ estado: 'en_correccion', porPagina: 1 }).subscribe({
      next: (r) => {
        if (r.ok && r.data) this.correccion.set(r.data.total);
        this.cdr.detectChanges();
      },
    });
    if (this.auth.tieneRol('admin')) {
      this.ticketsSrv.entregaPendientes('', null).subscribe({
        next: (r) => {
          if (r.ok && r.data) {
            this.pendientesEntrega.set(r.data.reduce((n, g) => n + g.total, 0));
          }
          this.cdr.detectChanges();
        },
      });
    }
  }
}
