import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CurpService } from '../../core/curp';
import { AuthService } from '../../core/auth';
import { Ticket } from '../../core/models';

@Component({
  selector: 'app-curp-lista',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fila-entre" style="margin-bottom:1.25rem">
      <div>
        <h2 style="margin:0">Trámites CURP</h2>
        <p class="silencio pequeno" style="margin:0.15rem 0 0">Área independiente de los oficios de administración.</p>
      </div>
      @if (puedeCrear()) {
        <button class="btn btn-primario" (click)="nuevo()">+ Nuevo trámite CURP</button>
      }
    </div>

    @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

    <div class="card">
      <div class="card-cuerpo">
        <input class="input" type="search" placeholder="Buscar por folio, CURP o asunto…"
               [ngModel]="q()" (ngModelChange)="onBuscar($event)" />
      </div>

      @if (cargando()) {
        <div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div>
      } @else if (items().length === 0) {
        <div class="vacio">No hay trámites CURP registrados.</div>
      } @else {
        <table class="tabla">
          <thead>
            <tr>
              <th style="width:160px">Folio</th>
              <th style="width:200px">CURP</th>
              <th>Asunto</th>
              <th style="width:90px" class="centrado">Docs.</th>
              <th style="width:130px">Registrado</th>
            </tr>
          </thead>
          <tbody>
            @for (t of items(); track t.id) {
              <tr (click)="abrir(t)" style="cursor:pointer">
                <td class="mono pequeno">{{ t.folio }}</td>
                <td class="mono">{{ t.curp }}</td>
                <td>{{ t.asunto }}</td>
                <td class="centrado mono">{{ t.totalArchivos }}</td>
                <td class="pequeno">{{ t.creadoEn | date:'dd/MM/yy HH:mm' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }

      <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
        <span class="silencio pequeno">{{ total() }} resultado(s)</span>
        <div class="fila" style="gap:0.5rem; align-items:center">
          <button class="btn btn-neutro btn-sm" (click)="pagina(pag() - 1)" [disabled]="pag() <= 1">Anterior</button>
          <span class="pequeno silencio">Pág. {{ pag() }} de {{ totalPaginas() }}</span>
          <button class="btn btn-neutro btn-sm" (click)="pagina(pag() + 1)" [disabled]="pag() >= totalPaginas()">Siguiente</button>
        </div>
      </div>
    </div>
  `,
})
export class CurpLista implements OnInit {
  protected items = signal<Ticket[]>([]);
  protected total = signal(0);
  protected pag = signal(1);
  protected q = signal('');
  protected cargando = signal(true);
  protected error = signal('');
  private readonly porPagina = 20;
  private debounce?: ReturnType<typeof setTimeout>;

  constructor(
    private curpSrv: CurpService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  puedeCrear(): boolean {
    return this.auth.tieneRol('oficialia', 'curp');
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
    this.curpSrv.listar(this.q().trim(), this.pag(), this.porPagina).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) {
          this.items.set(resp.data.items);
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

  abrir(t: Ticket): void {
    this.router.navigate(['/curp', t.id]);
  }

  nuevo(): void {
    this.router.navigate(['/curp/nuevo']);
  }
}