import {
  Component,
  signal,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TicketsService } from '../../core/tickets';
import { OficialiasService } from '../../core/oficialias';
import { AuthService } from '../../core/auth';
import { Ticket, Oficialia } from '../../core/models';

@Component({
  selector: 'app-atendidos',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="margin-bottom:1rem">
      <h2 style="margin-bottom:0.15rem">Oficios atendidos</h2>
      <p class="silencio pequeno" style="margin:0">Trámites cerrados. Quedan como registro definitivo; aquí consultas su estado de entrega.</p>
    </div>

    <div class="card" style="margin-bottom:1.25rem">
      <div class="card-cuerpo filtros">
        <div class="campo crece" style="margin:0">
          <label for="q">Buscar</label>
          <input id="q" class="input" type="search" placeholder="Folio, asunto…"
                 [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="aplicar()" />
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
        <div class="campo" style="margin:0; min-width:180px">
          <label for="rec">Entrega</label>
          <select id="rec" class="select" [ngModel]="recepcion()" (ngModelChange)="recepcion.set($event)">
            <option [ngValue]="null">Todas</option>
            <option [ngValue]="'pendiente'">Pendientes de entrega</option>
            <option [ngValue]="'recibido'">Ya recibidos</option>
          </select>
        </div>
        <button class="btn btn-neutro" (click)="aplicar()">Filtrar</button>
      </div>
    </div>

    <div class="card">
      @if (cargando()) {
        <div class="vacio"><span class="spinner"></span></div>
      } @else if (error()) {
        <div class="card-cuerpo"><div class="aviso aviso-error">{{ error() }}</div></div>
      } @else if (filtrados().length === 0) {
        <div class="vacio">No hay oficios atendidos que coincidan.</div>
      } @else {
        <table class="tabla">
          <thead>
            <tr>
              <th style="width:150px">Folio</th>
              <th>Asunto</th>
              @if (auth.tieneRol('admin')) { <th style="width:170px">Oficialía</th> }
              <th style="width:150px">Entrega</th>
              <th style="width:120px">Cerrado</th>
            </tr>
          </thead>
          <tbody>
            @for (t of filtrados(); track t.id) {
              <tr (click)="abrir(t)">
                <td class="mono negrita">{{ t.folio }}</td>
                <td>{{ t.asunto }}</td>
                @if (auth.tieneRol('admin')) { <td class="pequeno">{{ t.oficialiaNombre || '—' }}</td> }
                <td>
                  @if (t.recepcion === 'recibido') {
                    <span class="marca-rec recibido">Recibido</span>
                  } @else {
                    <span class="marca-rec pendiente">Pendiente</span>
                  }
                </td>
                <td class="pequeno silencio">{{ t.actualizadoEn | date:'dd/MM/yy HH:mm' }}</td>
              </tr>
            }
          </tbody>
        </table>
        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <span class="silencio pequeno">{{ filtrados().length }} de {{ total() }} atendido(s)</span>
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
    .filtros { display: flex; gap: 1rem; align-items: flex-end; flex-wrap: wrap; }
    .marca-rec { display: inline-block; font-size: 0.74rem; font-weight: 700; padding: 0.15rem 0.55rem; border-radius: 999px; }
    .marca-rec.recibido { color: #1f7a46; background: #e8f3ec; }
    .marca-rec.pendiente { color: #9a6400; background: #fbf1dc; }
  `,
})
export class Atendidos implements OnInit {
  protected tickets = signal<Ticket[]>([]);
  protected total = signal(0);
  protected pagina = signal(1);
  protected porPagina = signal(20);
  protected cargando = signal(true);
  protected error = signal('');

  protected q = signal('');
  protected oficialiaFiltro = signal<number | null>(null);
  protected recepcion = signal<'pendiente' | 'recibido' | null>(null);
  protected oficialias = signal<Oficialia[]>([]);

  constructor(
    private ticketsSrv: TicketsService,
    private oficialiasSrv: OficialiasService,
    protected auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (this.auth.tieneRol('admin')) {
      this.oficialiasSrv.listar().subscribe({
        next: (resp) => {
          if (resp.ok && resp.data) this.oficialias.set(resp.data);
          this.cdr.detectChanges();
        },
      });
    }
    this.cargar();
  }

  filtrados(): Ticket[] {
    const r = this.recepcion();
    if (!r) return this.tickets();
    return this.tickets().filter((t) => t.recepcion === r);
  }

  totalPaginas(): number {
    return Math.max(1, Math.ceil(this.total() / this.porPagina()));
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

  private cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.ticketsSrv
      .listar({
        q: this.q().trim() || undefined,
        estado: 'cerrado',
        oficialiaId: this.oficialiaFiltro(),
        pagina: this.pagina(),
        porPagina: this.porPagina(),
      })
      .subscribe({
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
}
