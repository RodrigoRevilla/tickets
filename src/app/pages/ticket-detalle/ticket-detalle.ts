import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TicketsService } from '../../core/tickets';
import { AuthService } from '../../core/auth';
import { Ticket, Archivo, BitacoraEntrada, EstadoTicket, ESTADOS } from '../../core/models';

@Component({
  selector: 'app-ticket-detalle',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn btn-fantasma btn-sm" (click)="volver()" style="margin-bottom:0.75rem">← Tickets</a>

    @if (cargando()) {
      <div class="card"><div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div></div>
    } @else if (error()) {
      <div class="aviso aviso-error">{{ error() }}</div>
    } @else if (ticket(); as t) {
      <div class="fila-entre" style="margin-bottom:1.25rem; align-items:flex-start">
        <div>
          <div class="fila" style="align-items:center; gap:0.75rem">
            <h2 class="mono" style="margin:0">{{ t.folio }}</h2>
            <span class="badge badge-{{ t.estado }}">{{ etiquetaEstado(t.estado) }}</span>
          </div>
          <p style="margin:0.35rem 0 0; font-size:1.05rem">{{ t.asunto }}</p>
          <p class="silencio pequeno" style="margin:0.15rem 0 0">
            {{ t.tipoNombre }} · Creado por {{ t.creadoPorNombre }} · {{ t.creadoEn | date:'dd/MM/yyyy HH:mm' }}
            @if (t.oficialiaNombre) { · {{ t.oficialiaNombre }} }
          </p>
        </div>
      </div>

      @if (t.estado === 'cerrado') {
        <div class="aviso aviso-info" style="margin-bottom:1.25rem">
          Este oficio está <strong>cerrado</strong>. Queda como registro definitivo y no puede editarse ni cambiar de estado.
        </div>
      }

      <div class="rejilla">
        <div class="espaciado">
          @if (enCorreccion(t)) {
            <div class="card" style="border-color:var(--correccion-bg)">
              <div class="card-titulo"><h4 style="margin:0">Corrección del oficio</h4></div>
              <div class="card-cuerpo">
                <div class="campo">
                  <label for="easunto">Asunto</label>
                  <input id="easunto" class="input" [ngModel]="editAsunto()" (ngModelChange)="editAsunto.set($event)" [disabled]="guardandoTexto()" />
                </div>
                <div class="campo" style="margin-bottom:0.75rem">
                  <label for="edesc">Descripción</label>
                  <textarea id="edesc" class="textarea" style="min-height:90px" [ngModel]="editDescripcion()" (ngModelChange)="editDescripcion.set($event)" [disabled]="guardandoTexto()"></textarea>
                </div>
                <button class="btn btn-primario" (click)="guardarTexto()" [disabled]="guardandoTexto() || !editAsunto().trim()">
                  @if (guardandoTexto()) { <span class="spinner"></span> Guardando… }
                  @else { Guardar corrección }
                </button>
              </div>
            </div>
          } @else if (t.descripcion) {
            <div class="card"><div class="card-titulo"><h4 style="margin:0">Descripción</h4></div>
              <div class="card-cuerpo" style="white-space:pre-wrap">{{ t.descripcion }}</div></div>
          }

          <div class="card">
            <div class="card-titulo fila-entre">
              <h4 style="margin:0">Documentos ({{ archivos().length }})</h4>
              @if (t.estado !== 'cerrado') {
                <button class="btn btn-neutro btn-sm" (click)="entrada.click()" [disabled]="subiendo()">
                  @if (subiendo()) { <span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span> Subiendo… }
                  @else { + Agregar PDF }
                </button>
                <input #entrada type="file" accept="application/pdf" multiple hidden (change)="onArchivos($event)" />
              }
            </div>
            @if (archivos().length === 0) {
              <div class="vacio">Sin documentos adjuntos.</div>
            } @else {
              <table class="tabla">
                <thead><tr><th>Archivo</th><th style="width:90px">Tamaño</th><th style="width:130px">Subido por</th><th style="width:230px"></th></tr></thead>
                <tbody>
                  @for (a of archivos(); track a.id) {
                    <tr style="cursor:default">
                      <td><span class="negrita pequeno">{{ a.nombreOriginal }}</span>
                        <div class="silencio" style="font-size:0.72rem; font-family:monospace">SHA-256: {{ a.sha256.slice(0, 16) }}…</div></td>
                      <td class="mono pequeno">{{ tamano(a.tamano) }}</td>
                      <td class="pequeno">{{ a.subidoPorNombre }}</td>
                      <td>
                        <div class="fila" style="gap:0.35rem; flex-wrap:wrap">
                          <button class="btn btn-fantasma btn-sm" (click)="ver(a)">Ver</button>
                          <button class="btn btn-fantasma btn-sm" (click)="descargar(a)">Descargar</button>
                          @if (enCorreccion(t)) {
                            <button class="btn btn-neutro btn-sm" (click)="repInput.click()" [disabled]="reemplazandoId() === a.id">
                              @if (reemplazandoId() === a.id) { <span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span> }
                              @else { Reemplazar }
                            </button>
                            <input #repInput type="file" accept="application/pdf" hidden (change)="onReemplazo($event, a)" />
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>

          <div class="card">
            <div class="card-titulo"><h4 style="margin:0">Bitácora</h4></div>
            <div class="card-cuerpo">
              @if (bitacora().length === 0) { <p class="silencio pequeno" style="margin:0">Sin movimientos.</p> }
              @else {
                <ol class="linea-tiempo">
                  @for (b of bitacora(); track b.id) {
                    <li>
                      <div class="punto"></div>
                      <div><span class="negrita pequeno">{{ b.accion }}</span>
                        @if (b.detalle) { <span class="pequeno"> — {{ b.detalle }}</span> }
                        <div class="silencio" style="font-size:0.75rem">{{ b.usuarioNombre }} · {{ b.creadoEn | date:'dd/MM/yy HH:mm' }}</div>
                      </div>
                    </li>
                  }
                </ol>
              }
            </div>
          </div>
        </div>

        <div class="espaciado">
          @if (auth.tieneRol('admin') && t.estado !== 'cerrado') {
            <div class="card">
              <div class="card-titulo"><h4 style="margin:0">Cambiar estado</h4></div>
              <div class="card-cuerpo">
                <div class="campo">
                  <label for="estado">Nuevo estado</label>
                  <select id="estado" class="select" [ngModel]="nuevoEstado()" (ngModelChange)="nuevoEstado.set($event)" [disabled]="guardando()">
                    @for (e of estados; track e.valor) { <option [ngValue]="e.valor">{{ e.etiqueta }}</option> }
                  </select>
                </div>
                <div class="campo" style="margin-bottom:0.75rem">
                  <label for="nota">Nota (opcional)</label>
                  <textarea id="nota" class="textarea" style="min-height:70px" maxlength="500"
                            [ngModel]="nota()" (ngModelChange)="nota.set($event)" [disabled]="guardando()"></textarea>
                </div>
                @if (nuevoEstado() === 'cerrado') {
                  <p class="silencio pequeno" style="margin:0 0 0.6rem">Al cerrar, el oficio queda definitivo y ya no podrá editarse.</p>
                }
                <button class="btn btn-primario" style="width:100%; justify-content:center"
                        (click)="aplicarEstado(t)" [disabled]="guardando() || nuevoEstado() === t.estado">
                  @if (guardando()) { <span class="spinner"></span> Guardando… }
                  @else { Actualizar estado }
                </button>
              </div>
            </div>
          }

          <div class="card">
            <div class="card-cuerpo pequeno">
              <div class="dato"><span class="silencio">Estado</span><span class="badge badge-{{ t.estado }}">{{ etiquetaEstado(t.estado) }}</span></div>
              <div class="dato"><span class="silencio">Documentos</span><span class="negrita">{{ archivos().length }}</span></div>
              <div class="dato"><span class="silencio">Actualizado</span><span>{{ t.actualizadoEn | date:'dd/MM/yy HH:mm' }}</span></div>
            </div>
          </div>
        </div>
      </div>

      @if (visorUrl(); as url) {
        <div class="visor-overlay" (click)="cerrarVisor()">
          <div class="visor-caja" (click)="$event.stopPropagation()">
            <div class="visor-barra">
              <span class="negrita">{{ visorNombre() }}</span>
              <button class="btn btn-neutro btn-sm" (click)="cerrarVisor()">Cerrar ✕</button>
            </div>
            <iframe [src]="url" class="visor-marco"></iframe>
          </div>
        </div>
      }
    }
  `,
  styles: `
    .rejilla { display: grid; grid-template-columns: 1fr 320px; gap: 1.25rem; align-items: start; }
    @media (max-width: 860px) { .rejilla { grid-template-columns: 1fr; } }
    .linea-tiempo { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.9rem; }
    .linea-tiempo li { display: flex; gap: 0.7rem; }
    .punto { width: 9px; height: 9px; border-radius: 50%; background: var(--azul-500); margin-top: 5px; flex: none; box-shadow: 0 0 0 3px var(--azul-050); }
    .dato { display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0; border-bottom: var(--linea); }
    .dato:last-child { border-bottom: none; }
    .visor-overlay { position: fixed; inset: 0; z-index: 50; background: rgba(15, 23, 42, 0.72); display: flex; align-items: center; justify-content: center; padding: 2vh 2vw; }
    .visor-caja { background: #fff; border-radius: var(--radio); width: 96vw; height: 96vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.4); }
    .visor-barra { display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 1rem; border-bottom: var(--linea); flex: none; }
    .visor-marco { flex: 1; width: 100%; border: 0; display: block; }
  `,
})
export class TicketDetalle implements OnInit, OnDestroy {
  protected ticket = signal<Ticket | null>(null);
  protected archivos = signal<Archivo[]>([]);
  protected bitacora = signal<BitacoraEntrada[]>([]);
  protected cargando = signal(true);
  protected error = signal('');

  protected nuevoEstado = signal<EstadoTicket>('abierto');
  protected nota = signal('');
  protected guardando = signal(false);
  protected subiendo = signal(false);

  protected editAsunto = signal('');
  protected editDescripcion = signal('');
  protected guardandoTexto = signal(false);
  protected reemplazandoId = signal<number | null>(null);

  protected visorUrl = signal<SafeResourceUrl | null>(null);
  protected visorNombre = signal('');
  private visorRaw = '';

  protected readonly estados = ESTADOS;
  private id = 0;

  constructor(
    private ruta: ActivatedRoute,
    private router: Router,
    private ticketsSrv: TicketsService,
    protected auth: AuthService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.id = Number(this.ruta.snapshot.paramMap.get('id'));
    this.cargar();
  }

  ngOnDestroy(): void {
    if (this.visorRaw) URL.revokeObjectURL(this.visorRaw);
  }

  etiquetaEstado(e: EstadoTicket): string {
    return this.estados.find((x) => x.valor === e)?.etiqueta ?? e;
  }

  enCorreccion(t: Ticket): boolean {
    return t.estado === 'en_correccion';
  }

  tamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  private cargar(): void {
    this.cargando.set(true);
    this.ticketsSrv.detalle(this.id).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) {
          this.ticket.set(resp.data.ticket);
          this.archivos.set(resp.data.archivos);
          this.bitacora.set(resp.data.bitacora);
          this.nuevoEstado.set(resp.data.ticket.estado);
          this.editAsunto.set(resp.data.ticket.asunto);
          this.editDescripcion.set(resp.data.ticket.descripcion);
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo cargar el ticket.');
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

  aplicarEstado(t: Ticket): void {
    if (this.guardando() || this.nuevoEstado() === t.estado) return;
    this.guardando.set(true);
    this.ticketsSrv.cambiarEstado(this.id, this.nuevoEstado(), this.nota().trim()).subscribe({
      next: (resp) => {
        this.guardando.set(false);
        if (resp.ok) {
          this.nota.set('');
          this.cargar();
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo actualizar el estado.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  guardarTexto(): void {
    if (this.guardandoTexto() || !this.editAsunto().trim()) return;
    this.guardandoTexto.set(true);
    this.error.set('');
    this.ticketsSrv.editar(this.id, this.editAsunto().trim(), this.editDescripcion().trim()).subscribe({
      next: (resp) => {
        this.guardandoTexto.set(false);
        if (resp.ok) this.cargar();
        else this.error.set(resp.error?.message ?? 'No se pudo guardar la corrección.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoTexto.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  onArchivos(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const pdfs = Array.from(input.files).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    input.value = '';
    if (pdfs.length === 0) {
      this.error.set('Solo se permiten archivos PDF.');
      return;
    }
    this.subiendo.set(true);
    this.error.set('');
    this.ticketsSrv.agregarArchivos(this.id, pdfs).subscribe({
      next: (resp) => {
        this.subiendo.set(false);
        if (resp.ok) this.cargar();
        else this.error.set(resp.error?.message ?? 'No se pudieron subir los archivos.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.subiendo.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  onReemplazo(ev: Event, a: Archivo): void {
    const input = ev.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const f = input.files[0];
    input.value = '';
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      this.error.set('Solo se permiten archivos PDF.');
      return;
    }
    this.reemplazandoId.set(a.id);
    this.error.set('');
    this.ticketsSrv.reemplazarArchivo(this.id, a.id, f).subscribe({
      next: (resp) => {
        this.reemplazandoId.set(null);
        if (resp.ok) this.cargar();
        else this.error.set(resp.error?.message ?? 'No se pudo reemplazar el documento.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.reemplazandoId.set(null);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  ver(a: Archivo): void {
    this.error.set('');
    this.ticketsSrv.descargar(this.id, a.id).subscribe({
      next: (blob) => {
        if (this.visorRaw) URL.revokeObjectURL(this.visorRaw);
        this.visorRaw = URL.createObjectURL(blob);
        this.visorUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.visorRaw));
        this.visorNombre.set(a.nombreOriginal);
        this.cdr.detectChanges();
      },
      error: () => {
        this.error.set('No se pudo abrir el documento.');
        this.cdr.detectChanges();
      },
    });
  }

  cerrarVisor(): void {
    if (this.visorRaw) {
      URL.revokeObjectURL(this.visorRaw);
      this.visorRaw = '';
    }
    this.visorUrl.set(null);
  }

  descargar(a: Archivo): void {
    this.ticketsSrv.descargar(this.id, a.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = a.nombreOriginal;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.error.set('No se pudo descargar el archivo.');
        this.cdr.detectChanges();
      },
    });
  }

  volver(): void {
    this.router.navigate(['/tickets']);
  }
}