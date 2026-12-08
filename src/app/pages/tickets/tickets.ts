import {
  Component,
  signal,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { interval, merge, fromEvent, EMPTY, Subscription } from 'rxjs';
import { filter, switchMap, catchError } from 'rxjs/operators';
import { TicketsService } from '../../core/tickets';
import { OficialiasService } from '../../core/oficialias';
import { AuthService } from '../../core/auth';
import { Ticket, TipoTramite, EstadoTicket, ESTADOS, FiltrosTicket, Oficialia } from '../../core/models';

const POLL_MS = 20000;

@Component({
  selector: 'app-tickets',
  imports: [FormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
 <div style="margin-bottom:1rem">
      <h2 style="margin-bottom:0.15rem">Oficios</h2>
      <p class="silencio pequeno" style="margin:0">Trámites documentales registrados. Usa el filtro de estado para ver los atendidos (cerrados).</p>
    </div>

    <a class="cta-nuevo" routerLink="/tickets/nuevo">
      <span class="cta-mas">+</span>
      <span class="cta-txt">
        <span class="cta-titulo">Iniciar un nuevo trámite</span>
        <span class="cta-sub">Da clic aquí para registrar un ticket y adjuntar sus documentos</span>
      </span>
      <span class="cta-flecha">→</span>
    </a>

    <p class="silencio pequeno filtros-titulo">Lo de abajo es solo para buscar y filtrar trámites ya registrados.</p>

    <div class="card" style="margin-bottom:1.25rem">
      <div class="card-cuerpo filtros">
        <div class="campo crece" style="margin:0">
          <label for="q">Buscar</label>
          <input id="q" class="input" type="search" placeholder="Folio, asunto…"
                 [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="aplicar()" />
        </div>
        <div class="campo" style="margin:0; min-width:200px">
          <label for="tipo">Tipo de trámite</label>
          <select id="tipo" class="select" [ngModel]="tipoId()" (ngModelChange)="tipoId.set($event)">
            <option [ngValue]="null">Todos</option>
            @for (t of tipos(); track t.id) {
              <option [ngValue]="t.id">{{ t.nombre }}</option>
            }
          </select>
        </div>
        <div class="campo" style="margin:0; min-width:170px">
          <label for="estado">Estado</label>
          <select id="estado" class="select" [ngModel]="estado()" (ngModelChange)="estado.set($event)">
            <option [ngValue]="null">Todos</option>
            @for (e of estados; track e.valor) {
              <option [ngValue]="e.valor">{{ e.etiqueta }}</option>
            }
          </select>
        </div>
        @if (auth.tieneRol('admin')) {
          <div class="campo" style="margin:0; min-width:200px">
            <label for="ofic">Oficialía</label>
            <select id="ofic" class="select" [ngModel]="oficialiaFiltro()" (ngModelChange)="oficialiaFiltro.set($event)">
              <option [ngValue]="null">Todas</option>
              @for (o of oficialias(); track o.id) {
                <option [ngValue]="o.id">{{ o.nombre }}</option>
              }
            </select>
          </div>
        }
        <button class="btn btn-neutro" (click)="aplicar()">Filtrar</button>
      </div>
    </div>

    <div class="card">
      @if (cargando()) {
        <div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div>
      } @else if (error()) {
        <div class="card-cuerpo"><div class="aviso aviso-error">{{ error() }}</div></div>
      } @else if (tickets().length === 0) {
        <div class="vacio">No hay tickets que coincidan con la búsqueda.</div>
      } @else {
        <table class="tabla">
          <thead>
            <tr>
              <th style="width:150px">Folio</th>
              <th>Asunto</th>
              <th style="width:190px">Tipo</th>
              <th style="width:130px">Estado</th>
              <th style="width:90px" class="centrado">Docs.</th>
              <th style="width:120px">Actualizado</th>
            </tr>
          </thead>
          <tbody>
            @for (t of tickets(); track t.id) {
              <tr (click)="abrir(t)">
                <td class="mono negrita">{{ t.folio }}</td>
                <td>{{ t.asunto }}</td>
                <td class="pequeno">{{ t.tipoNombre }}</td>
                <td><span class="badge badge-{{ t.estado }}">{{ etiquetaEstado(t.estado) }}</span></td>
                <td class="centrado mono">{{ t.totalArchivos }}</td>
                <td class="pequeno silencio">{{ t.actualizadoEn | date:'dd/MM/yy HH:mm' }}</td>
              </tr>
            }
          </tbody>
        </table>

        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <div class="fila" style="gap:0.6rem; align-items:center">
            <span class="silencio pequeno">{{ total() }} resultado(s)</span>
            <span class="punto-vivo" title="Actualización automática cada 20 s"></span>
          </div>
          <div class="fila" style="gap:0.5rem; align-items:center">
            <button class="btn btn-neutro btn-sm" (click)="paginaAnterior()" [disabled]="pagina() <= 1">Anterior</button>
            <span class="pequeno">Pág. {{ pagina() }} de {{ totalPaginas() }}</span>
            <button class="btn btn-neutro btn-sm" (click)="paginaSiguiente()" [disabled]="pagina() >= totalPaginas()">Siguiente</button>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .cta-nuevo {
      display: flex; align-items: center; gap: 1rem;
      background: linear-gradient(135deg, var(--azul-600), var(--azul-700));
      color: #fff; padding: 1.15rem 1.4rem; border-radius: var(--radio);
      box-shadow: var(--sombra-fuerte); margin-bottom: 1rem;
      transition: transform 0.12s, box-shadow 0.12s;
    }
    .cta-nuevo:hover { text-decoration: none; color: #fff; transform: translateY(-2px); box-shadow: 0 12px 34px rgba(16,34,46,0.22); }
    .cta-mas { font-size: 2rem; font-weight: 800; line-height: 1; width: 52px; height: 52px; flex: none; display: grid; place-items: center; background: rgba(255,255,255,0.18); border-radius: 12px; }
    .cta-txt { display: flex; flex-direction: column; flex: 1; }
    .cta-titulo { font-size: 1.2rem; font-weight: 700; }
    .cta-sub { font-size: 0.88rem; color: #dbe8f3; margin-top: 0.15rem; }
    .cta-flecha { font-size: 1.6rem; opacity: 0.85; flex: none; }
    .filtros-titulo { margin: 0 0 0.4rem 0.15rem; }
    @media (max-width: 560px) { .cta-sub { display: none; } .cta-titulo { font-size: 1.05rem; } }
    .filtros { display: flex; gap: 1rem; align-items: flex-end; flex-wrap: wrap; }
  `,
})
export class Tickets implements OnInit, OnDestroy {
  protected tickets = signal<Ticket[]>([]);
  protected tipos = signal<TipoTramite[]>([]);
  protected total = signal(0);
  protected pagina = signal(1);
  protected porPagina = signal(20);
  protected cargando = signal(true);
  protected error = signal('');

  protected q = signal('');
  protected tipoId = signal<number | null>(null);
  protected estado = signal<EstadoTicket | null>(null);
  protected oficialiaFiltro = signal<number | null>(null);
  protected oficialias = signal<Oficialia[]>([]);

  protected readonly estados = ESTADOS;
  private polling?: Subscription;

  constructor(
    private ticketsSrv: TicketsService,
    private oficialiasSrv: OficialiasService,
    protected auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.ticketsSrv.tipos().subscribe({
      next: (resp) => {
        if (resp.ok && resp.data) this.tipos.set(resp.data);
        this.cdr.detectChanges();
      },
    });
    if (this.auth.tieneRol('admin')) {
      this.oficialiasSrv.listar().subscribe({
        next: (resp) => {
          if (resp.ok && resp.data) this.oficialias.set(resp.data);
          this.cdr.detectChanges();
        },
      });
    }
    this.cargar();
    this.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
  }

  totalPaginas(): number {
    return Math.max(1, Math.ceil(this.total() / this.porPagina()));
  }

  etiquetaEstado(e: EstadoTicket): string {
    return this.estados.find((x) => x.valor === e)?.etiqueta ?? e;
  }

  aplicar(): void {
    this.pagina.set(1);
    this.cargar();
  }

  paginaAnterior(): void {
    if (this.pagina() > 1) {
      this.pagina.update((p) => p - 1);
      this.cargar();
    }
  }

  paginaSiguiente(): void {
    if (this.pagina() < this.totalPaginas()) {
      this.pagina.update((p) => p + 1);
      this.cargar();
    }
  }

  abrir(t: Ticket): void {
    this.router.navigate(['/tickets', t.id]);
  }

  private filtrosActuales(): FiltrosTicket {
    return {
      q: this.q().trim() || undefined,
      tipoId: this.tipoId(),
      estado: this.estado(),
      oficialiaId: this.oficialiaFiltro(),
      pagina: this.pagina(),
      porPagina: this.porPagina(),
    };
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.ticketsSrv.listar(this.filtrosActuales()).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) {
          this.tickets.set(resp.data.items);
          this.total.set(resp.data.total);
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo cargar la lista.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  private iniciarPolling(): void {
    this.polling = merge(interval(POLL_MS), fromEvent(document, 'visibilitychange'))
      .pipe(
        filter(() => !document.hidden),
        switchMap(() => this.ticketsSrv.listar(this.filtrosActuales()).pipe(catchError(() => EMPTY))),
      )
      .subscribe((resp) => {
        if (resp.ok && resp.data) {
          this.tickets.set(resp.data.items);
          this.total.set(resp.data.total);
          this.cdr.detectChanges();
        }
      });
  }
}