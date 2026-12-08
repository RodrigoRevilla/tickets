import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit, OnDestroy, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CurpService } from '../../core/curp';
import { AuthService } from '../../core/auth';
import { Ticket, Archivo } from '../../core/models';

@Component({
  selector: 'app-curp-detalle',
  imports: [DatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn btn-fantasma btn-sm" (click)="volver()" style="margin-bottom:0.75rem">← Trámites CURP</a>

    @if (cargando()) {
      <div class="card"><div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div></div>
    } @else if (error()) {
      <div class="aviso aviso-error">{{ error() }}</div>
    } @else if (ticket(); as t) {
      <div style="margin-bottom:1.25rem">
        <h2 class="mono" style="margin:0">{{ t.folio }}</h2>
        <p style="margin:0.35rem 0 0; font-size:1.05rem">{{ t.asunto }}</p>
        <p class="silencio pequeno" style="margin:0.15rem 0 0">
          Registrado por {{ t.creadoPorNombre }} · {{ t.creadoEn | date:'dd/MM/yyyy HH:mm' }}
        </p>
      </div>

      <div class="card">
        <div class="card-titulo"><h4 style="margin:0">CURP</h4></div>
        <div class="card-cuerpo">
          <span class="mono negrita" style="font-size:1.15rem; letter-spacing:1px">{{ t.curp }}</span>
        </div>
      </div>

      <div class="card">
        <div class="card-titulo"><h4 style="margin:0">Documentos ({{ archivos().length }})</h4></div>
        @if (archivos().length === 0) {
          <div class="vacio">Sin documentos adjuntos.</div>
        } @else {
          <table class="tabla">
            <thead><tr><th>Archivo</th><th style="width:90px">Tamaño</th><th style="width:130px">Subido por</th><th style="width:180px"></th></tr></thead>
            <tbody>
              @for (a of archivos(); track a.id) {
                <tr style="cursor:default">
                  <td><span class="negrita pequeno">{{ a.nombreOriginal }}</span>
                    <div class="silencio" style="font-size:0.72rem; font-family:monospace">SHA-256: {{ a.sha256.slice(0, 16) }}…</div></td>
                  <td class="mono pequeno">{{ tamano(a.tamano) }}</td>
                  <td class="pequeno">{{ a.subidoPorNombre }}</td>
                  <td>
                    <div class="fila" style="gap:0.35rem">
                      <button class="btn btn-fantasma btn-sm" (click)="ver(a)">Ver</button>
                      <button class="btn btn-fantasma btn-sm" (click)="descargar(a)">Descargar</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      @if (auth.tieneRol('admin')) {
        <div class="card zona-peligro">
          <div class="card-titulo"><h4 style="margin:0; color:var(--error)">Zona de riesgo</h4></div>
          <div class="card-cuerpo">
            <p class="silencio pequeno" style="margin:0 0 0.6rem">Eliminar es permanente y solo para trámites registrados por error.</p>
            <button class="btn btn-peligro" (click)="abrirEliminar()">Eliminar trámite</button>
          </div>
        </div>
      }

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

      @if (mostrarEliminar()) {
        <div class="modal-overlay" (click)="cerrarEliminar()">
          <div class="modal-caja" (click)="$event.stopPropagation()">
            <h3 style="margin:0 0 0.35rem; color:var(--error)">Eliminar trámite {{ t.folio }}</h3>
            <p class="silencio pequeno" style="margin:0 0 1rem">Esta acción es permanente: se borrarán el trámite y sus documentos. Quedará un registro de quién lo eliminó y por qué. Completa los tres pasos para continuar.</p>

            @if (errorEliminar()) { <div class="aviso aviso-error" style="margin-bottom:0.85rem">{{ errorEliminar() }}</div> }

            <label class="chk">
              <input type="checkbox" [ngModel]="confirmaPermanente()" (ngModelChange)="confirmaPermanente.set($event)" [disabled]="eliminando()" />
              <span>Entiendo que esta acción es permanente y no se puede deshacer.</span>
            </label>

            <div class="campo" style="margin:0.85rem 0 0">
              <label for="folioc">Escribe el folio exacto para confirmar: <span class="mono negrita">{{ t.folio }}</span></label>
              <input id="folioc" class="input mono" [ngModel]="folioConfirma()" (ngModelChange)="folioConfirma.set($event)" [disabled]="eliminando()" placeholder="{{ t.folio }}" />
            </div>

            <div class="campo" style="margin:0.85rem 0 0">
              <label for="motivo">Motivo de la eliminación</label>
              <textarea id="motivo" class="textarea" style="min-height:70px" maxlength="500" [ngModel]="motivoEliminar()" (ngModelChange)="motivoEliminar.set($event)" [disabled]="eliminando()" placeholder="Ej. trámite duplicado, capturado por error…"></textarea>
            </div>

            <div class="fila" style="gap:0.5rem; justify-content:flex-end; margin-top:1.1rem">
              <button class="btn btn-neutro" (click)="cerrarEliminar()" [disabled]="eliminando()">Cancelar</button>
              <button class="btn btn-peligro" (click)="confirmarEliminar(t)" [disabled]="eliminando() || !puedeEliminar(t)">
                @if (eliminando()) { <span class="spinner"></span> Eliminando… }
                @else { Eliminar definitivamente }
              </button>
            </div>
          </div>
        </div>
      }
    }
  `,
  styles: `
    .visor-overlay { position: fixed; inset: 0; z-index: 50; background: rgba(15, 23, 42, 0.72); display: flex; align-items: center; justify-content: center; padding: 2vh 2vw; }
    .visor-caja { background: #fff; border-radius: var(--radio); width: 96vw; height: 96vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.4); }
    .visor-barra { display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 1rem; border-bottom: var(--linea); flex: none; }
    .visor-marco { flex: 1; width: 100%; border: 0; display: block; }
    .zona-peligro { border-color: #f3c9c9; }
    .btn-peligro { background: var(--error); color: #fff; }
    .btn-peligro:hover:not(:disabled) { background: #a81f1f; }
    .modal-overlay { position: fixed; inset: 0; z-index: 60; background: rgba(15,23,42,0.72); display: flex; align-items: center; justify-content: center; padding: 1rem; }
    .modal-caja { background: #fff; border-radius: var(--radio); width: 100%; max-width: 480px; padding: 1.4rem; box-shadow: 0 20px 60px rgba(0,0,0,0.4); }
    .chk { display: flex; gap: 0.55rem; align-items: flex-start; font-size: 0.9rem; cursor: pointer; }
    .chk input { margin-top: 0.2rem; }
  `,
})
export class CurpDetalle implements OnInit, OnDestroy {
  protected ticket = signal<Ticket | null>(null);
  protected archivos = signal<Archivo[]>([]);
  protected cargando = signal(true);
  protected error = signal('');
  protected visorUrl = signal<SafeResourceUrl | null>(null);
  protected visorNombre = signal('');
  private visorRaw = '';
  private id = 0;

  protected mostrarEliminar = signal(false);
  protected confirmaPermanente = signal(false);
  protected folioConfirma = signal('');
  protected motivoEliminar = signal('');
  protected eliminando = signal(false);
  protected errorEliminar = signal('');

  constructor(
    private ruta: ActivatedRoute,
    private router: Router,
    private curpSrv: CurpService,
    protected auth: AuthService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.id = Number(this.ruta.snapshot.paramMap.get('id'));
    this.curpSrv.detalle(this.id).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) {
          this.ticket.set(resp.data.ticket);
          this.archivos.set(resp.data.archivos);
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo cargar el trámite.');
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

  ngOnDestroy(): void {
    if (this.visorRaw) URL.revokeObjectURL(this.visorRaw);
  }

  tamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  ver(a: Archivo): void {
    this.error.set('');
    this.curpSrv.descargar(this.id, a.id).subscribe({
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

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.visorUrl()) {
      this.cerrarVisor();
    } else if (this.mostrarEliminar()) {
      this.cerrarEliminar();
    }
  }

  descargar(a: Archivo): void {
    this.curpSrv.descargar(this.id, a.id).subscribe({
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

  abrirEliminar(): void {
    this.confirmaPermanente.set(false);
    this.folioConfirma.set('');
    this.motivoEliminar.set('');
    this.errorEliminar.set('');
    this.mostrarEliminar.set(true);
  }

  cerrarEliminar(): void {
    if (this.eliminando()) return;
    this.mostrarEliminar.set(false);
  }

  puedeEliminar(t: Ticket): boolean {
    return (
      this.confirmaPermanente() &&
      this.folioConfirma().trim() === t.folio &&
      this.motivoEliminar().trim().length > 0
    );
  }

  confirmarEliminar(t: Ticket): void {
    if (!this.puedeEliminar(t) || this.eliminando()) return;
    this.eliminando.set(true);
    this.errorEliminar.set('');
    this.curpSrv.eliminar(this.id, this.folioConfirma().trim(), this.motivoEliminar().trim()).subscribe({
      next: (resp) => {
        this.eliminando.set(false);
        if (resp.ok) {
          this.mostrarEliminar.set(false);
          this.router.navigate(['/curp']);
        } else {
          this.errorEliminar.set(resp.error?.message ?? 'No se pudo eliminar el trámite.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.eliminando.set(false);
        this.errorEliminar.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  volver(): void {
    this.router.navigate(['/curp']);
  }
}