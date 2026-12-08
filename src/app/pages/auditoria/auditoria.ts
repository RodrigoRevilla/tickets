import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuditoriaService } from '../../core/auditoria';
import { Eliminacion } from '../../core/models';

@Component({
  selector: 'app-auditoria',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="margin-bottom:1.25rem">
      <h2 style="margin:0">Auditoría de eliminaciones</h2>
      <p class="silencio pequeno" style="margin:0.15rem 0 0">Registro permanente de los oficios y trámites eliminados. Solo lectura.</p>
    </div>

    @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

    <div class="card">
      <div class="card-cuerpo">
        <input class="input" type="search" placeholder="Buscar por folio, tipo, quién eliminó o motivo…"
               [ngModel]="q()" (ngModelChange)="onBuscar($event)" />
      </div>

      @if (cargando()) {
        <div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div>
      } @else if (items().length === 0) {
        <div class="vacio">No hay eliminaciones registradas.</div>
      } @else {
        <table class="tabla">
          <thead>
            <tr>
              <th style="width:150px">Folio</th>
              <th style="width:170px">Tipo</th>
              <th style="width:70px">Área</th>
              <th style="width:150px">Eliminó</th>
              <th>Motivo</th>
              <th style="width:130px">Fecha</th>
            </tr>
          </thead>
          <tbody>
            @for (e of items(); track e.id) {
              <tr style="cursor:default">
                <td class="mono pequeno">{{ e.folio }}</td>
                <td class="pequeno">{{ e.tipoNombre }}</td>
                <td class="pequeno">{{ e.area === 'curp' ? 'CURP' : 'Normal' }}</td>
                <td class="pequeno negrita">{{ e.eliminadoPorNombre }}</td>
                <td class="pequeno">{{ e.motivo }}</td>
                <td class="pequeno silencio">{{ e.creadoEn | date:'dd/MM/yy HH:mm' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }

      <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
        <span class="silencio pequeno">{{ total() }} registro(s)</span>
        <div class="fila" style="gap:0.5rem; align-items:center">
          <button class="btn btn-neutro btn-sm" (click)="pagina(pag() - 1)" [disabled]="pag() <= 1">Anterior</button>
          <span class="pequeno silencio">Pág. {{ pag() }} de {{ totalPaginas() }}</span>
          <button class="btn btn-neutro btn-sm" (click)="pagina(pag() + 1)" [disabled]="pag() >= totalPaginas()">Siguiente</button>
        </div>
      </div>
    </div>
  `,
})
export class Auditoria implements OnInit {
  protected items = signal<Eliminacion[]>([]);
  protected total = signal(0);
  protected pag = signal(1);
  protected q = signal('');
  protected cargando = signal(true);
  protected error = signal('');
  private readonly porPagina = 20;
  private debounce?: ReturnType<typeof setTimeout>;

  constructor(
    private auditoriaSrv: AuditoriaService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  totalPaginas(): number {
    return Math.max(1, Math.ceil(this.total() / this.porPagina));
  }

  onBuscar(v: string): void {
    this.q.set(v);
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => {
      this.pag.set(1);
      this.cargar();
    }, 350);
  }

  pagina(p: number): void {
    if (p < 1 || p > this.totalPaginas()) return;
    this.pag.set(p);
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.auditoriaSrv.eliminaciones(this.q().trim(), this.pag(), this.porPagina).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) {
          this.items.set(resp.data.items);
          this.total.set(resp.data.total);
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo cargar el historial.');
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