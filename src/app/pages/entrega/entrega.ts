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
import { GrupoEntrega, Ticket, Oficialia } from '../../core/models';

@Component({
  selector: 'app-entrega',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="margin-bottom:1rem">
      <h2 style="margin-bottom:0.15rem">Entrega presencial</h2>
      <p class="silencio pequeno" style="margin:0">Marca los oficios que cada oficialía trae y recíbelos. Solo aparecen los trámites ya atendidos (cerrados).</p>
    </div>

    <div class="tabs">
      <button class="tab" [class.activo]="vista() === 'pendientes'" (click)="cambiarVista('pendientes')">
        Pendientes @if (totalPendientes() > 0) { <span class="cuenta">{{ totalPendientes() }}</span> }
      </button>
      <button class="tab" [class.activo]="vista() === 'recibidos'" (click)="cambiarVista('recibidos')">Recibidos</button>
    </div>

    <div class="card" style="margin:1rem 0 1.25rem">
      <div class="card-cuerpo filtros">
        <div class="campo crece" style="margin:0">
          <label for="q">Buscar</label>
          <input id="q" class="input" type="search" placeholder="Folio, asunto…"
                 [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="cargar()" />
        </div>
        <div class="campo" style="margin:0; min-width:200px">
          <label for="ofic">Oficialía</label>
          <select id="ofic" class="select" [ngModel]="oficialiaFiltro()" (ngModelChange)="oficialiaFiltro.set($event)">
            <option [ngValue]="null">Todas</option>
            @for (o of oficialias(); track o.id) {
              <option [ngValue]="o.id">{{ o.nombre }}</option>
            }
          </select>
        </div>
        <button class="btn btn-neutro" (click)="cargar()">Filtrar</button>
      </div>
    </div>

    @if (mensaje()) { <div class="aviso aviso-ok" style="margin-bottom:1rem">{{ mensaje() }}</div> }
    @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

    @if (cargando()) {
      <div class="card"><div class="vacio"><span class="spinner"></span></div></div>
    } @else if (vista() === 'pendientes') {
      @if (grupos().length === 0) {
        <div class="card"><div class="vacio">No hay oficios pendientes de entrega. 🎉</div></div>
      } @else {
        @for (g of grupos(); track g.oficialiaId) {
          <div class="card grupo">
            <div class="grupo-cab">
              <div>
                <h3 class="grupo-nombre">{{ g.oficialiaNombre }}</h3>
                <span class="silencio pequeno">{{ g.total }} oficio(s) pendiente(s)</span>
              </div>
              <div class="fila" style="gap:0.5rem">
                <button class="btn btn-neutro btn-sm" (click)="recibirSeleccionados(g)"
                        [disabled]="seleccionadosDe(g) === 0 || enviando()">
                  Recibir seleccionados ({{ seleccionadosDe(g) }})
                </button>
                <button class="btn btn-primario btn-sm" (click)="recibirTodos(g)" [disabled]="enviando()">
                  Recibir todos
                </button>
              </div>
            </div>
            <table class="tabla">
              <thead>
                <tr>
                  <th style="width:42px" class="centrado">
                    <input type="checkbox" [checked]="todosMarcados(g)" (change)="alternarGrupo(g, $event)" />
                  </th>
                  <th style="width:150px">Folio</th>
                  <th>Asunto</th>
                  <th style="width:180px">Tipo</th>
                </tr>
              </thead>
              <tbody>
                @for (t of g.tickets; track t.id) {
                  <tr [class.marcado]="estaSel(t.id)">
                    <td class="centrado">
                      <input type="checkbox" [checked]="estaSel(t.id)" (change)="alternar(t.id)" />
                    </td>
                    <td class="mono negrita"><a (click)="abrir(t); $event.stopPropagation()">{{ t.folio }}</a></td>
                    <td>{{ t.asunto }}</td>
                    <td class="pequeno">{{ t.tipoNombre }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    } @else {
      @if (recibidos().length === 0) {
        <div class="card"><div class="vacio">Aún no hay oficios recibidos.</div></div>
      } @else {
        <div class="card">
          <table class="tabla">
            <thead>
              <tr>
                <th style="width:150px">Folio</th>
                <th>Asunto</th>
                <th style="width:170px">Oficialía</th>
                <th style="width:160px">Recibido por</th>
                <th style="width:120px">Fecha</th>
                <th style="width:90px"></th>
              </tr>
            </thead>
            <tbody>
              @for (t of recibidos(); track t.id) {
                <tr>
                  <td class="mono negrita"><a (click)="abrir(t)">{{ t.folio }}</a></td>
                  <td>{{ t.asunto }}</td>
                  <td class="pequeno">{{ t.oficialiaNombre || '—' }}</td>
                  <td class="pequeno">{{ t.recibidoPorNombre || '—' }}</td>
                  <td class="pequeno silencio">{{ t.recibidoEn ? (t.recibidoEn | date:'dd/MM/yy HH:mm') : '—' }}</td>
                  <td>
                    <button class="btn btn-fantasma btn-sm" (click)="deshacer(t)" [disabled]="enviando()">Deshacer</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    }
  `,
  styles: `
    .filtros { display: flex; gap: 1rem; align-items: flex-end; flex-wrap: wrap; }
    .tabs { display: flex; gap: 0.3rem; border-bottom: 2px solid var(--gris-200); }
    .tab { background: none; border: none; padding: 0.6rem 1rem; font: inherit; font-weight: 600; color: var(--gris-500); cursor: pointer; border-bottom: 3px solid transparent; margin-bottom: -2px; display: flex; align-items: center; gap: 0.4rem; }
    .tab:hover { color: var(--guinda, #611232); }
    .tab.activo { color: var(--guinda, #611232); border-bottom-color: var(--guinda, #611232); }
    .cuenta { background: var(--guinda, #611232); color: #fff; font-size: 0.72rem; font-weight: 700; padding: 0.05rem 0.45rem; border-radius: 999px; }
    .grupo { margin-bottom: 1rem; }
    .grupo-cab { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.9rem 1.1rem; border-bottom: var(--linea); flex-wrap: wrap; }
    .grupo-nombre { margin: 0; font-size: 1.05rem; color: var(--guinda, #611232); }
    .tabla tr.marcado { background: var(--guinda-050, #faf3f5); }
    .tabla input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }
  `,
})
export class Entrega implements OnInit {
  protected vista = signal<'pendientes' | 'recibidos'>('pendientes');
  protected grupos = signal<GrupoEntrega[]>([]);
  protected recibidos = signal<Ticket[]>([]);
  protected seleccion = signal<Set<number>>(new Set());
  protected oficialias = signal<Oficialia[]>([]);

  protected q = signal('');
  protected oficialiaFiltro = signal<number | null>(null);
  protected cargando = signal(true);
  protected enviando = signal(false);
  protected error = signal('');
  protected mensaje = signal('');

  constructor(
    private ticketsSrv: TicketsService,
    private oficialiasSrv: OficialiasService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.oficialiasSrv.listar().subscribe({
      next: (resp) => {
        if (resp.ok && resp.data) this.oficialias.set(resp.data);
        this.cdr.detectChanges();
      },
    });
    this.cargar();
  }

  totalPendientes(): number {
    return this.grupos().reduce((n, g) => n + g.total, 0);
  }

  cambiarVista(v: 'pendientes' | 'recibidos'): void {
    this.vista.set(v);
    this.mensaje.set('');
    this.error.set('');
    this.cargar();
  }

  estaSel(id: number): boolean {
    return this.seleccion().has(id);
  }

  seleccionadosDe(g: GrupoEntrega): number {
    const s = this.seleccion();
    return g.tickets.filter((t) => s.has(t.id)).length;
  }

  todosMarcados(g: GrupoEntrega): boolean {
    return g.tickets.length > 0 && this.seleccionadosDe(g) === g.tickets.length;
  }

  alternar(id: number): void {
    const s = new Set(this.seleccion());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this.seleccion.set(s);
  }

  alternarGrupo(g: GrupoEntrega, ev: Event): void {
    const marcar = (ev.target as HTMLInputElement).checked;
    const s = new Set(this.seleccion());
    for (const t of g.tickets) {
      if (marcar) s.add(t.id);
      else s.delete(t.id);
    }
    this.seleccion.set(s);
  }

  recibirSeleccionados(g: GrupoEntrega): void {
    const s = this.seleccion();
    const ids = g.tickets.filter((t) => s.has(t.id)).map((t) => t.id);
    if (ids.length === 0) return;
    this.enviar(ids);
  }

  recibirTodos(g: GrupoEntrega): void {
    const ids = g.tickets.map((t) => t.id);
    if (ids.length === 0) return;
    if (!confirm(`¿Recibir los ${ids.length} oficios de ${g.oficialiaNombre}?`)) return;
    this.enviar(ids);
  }

  private enviar(ids: number[]): void {
    this.enviando.set(true);
    this.error.set('');
    this.mensaje.set('');
    this.ticketsSrv.entregaRecibir(ids).subscribe({
      next: (resp) => {
        this.enviando.set(false);
        if (resp.ok && resp.data) {
          this.mensaje.set(`${resp.data.recibidos} oficio(s) marcados como recibidos.`);
          this.seleccion.set(new Set());
          this.cargar();
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo registrar la recepción.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  deshacer(t: Ticket): void {
    if (!confirm(`¿Revertir la recepción del oficio ${t.folio}? Volverá a pendientes.`)) return;
    this.enviando.set(true);
    this.ticketsSrv.entregaDeshacer(t.id).subscribe({
      next: (resp) => {
        this.enviando.set(false);
        if (resp.ok) {
          this.mensaje.set(`El oficio ${t.folio} volvió a pendientes de entrega.`);
          this.cargar();
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo revertir.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  abrir(t: Ticket): void {
    this.router.navigate(['/tickets', t.id]);
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    const q = this.q().trim();
    const of = this.oficialiaFiltro();
    if (this.vista() === 'pendientes') {
      this.ticketsSrv.entregaPendientes(q, of).subscribe({
        next: (resp) => {
          this.cargando.set(false);
          if (resp.ok && resp.data) this.grupos.set(resp.data);
          else this.error.set(resp.error?.message ?? 'No se pudo cargar.');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.cargando.set(false);
          this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
          this.cdr.detectChanges();
        },
      });
    } else {
      this.ticketsSrv.entregaRecibidos(q, of).subscribe({
        next: (resp) => {
          this.cargando.set(false);
          if (resp.ok && resp.data) this.recibidos.set(resp.data);
          else this.error.set(resp.error?.message ?? 'No se pudo cargar.');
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
}
