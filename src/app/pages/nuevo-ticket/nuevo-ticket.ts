import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TicketsService } from '../../core/tickets';
import { TipoTramite } from '../../core/models';

interface ArchivoSel {
  file: File;
  error?: string;
}

const MAX_MB = 25;

@Component({
  selector: 'app-nuevo-ticket',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="max-width:760px; margin:0 auto">
      <a class="btn btn-fantasma btn-sm" (click)="volver()" style="margin-bottom:0.75rem">← Volver</a>
      <h2>Nuevo ticket</h2>
      <p class="silencio pequeno" style="margin-top:-0.25rem">Registra un trámite y adjunta sus documentos PDF.</p>

      @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

      <div class="card">
        <div class="card-cuerpo">
          <div class="campo">
            <label for="tipo">Tipo de trámite *</label>
            <select id="tipo" class="select" [ngModel]="tipoId()" (ngModelChange)="tipoId.set($event)" [disabled]="enviando()">
              <option [ngValue]="null" disabled>Selecciona…</option>
              @for (t of tipos(); track t.id) {
                <option [ngValue]="t.id">{{ t.nombre }}</option>
              }
            </select>
          </div>

          <div class="campo">
            <label for="asunto">Asunto *</label>
            <input id="asunto" class="input" type="text" maxlength="160"
                   placeholder="Referencia breve del trámite"
                   [ngModel]="asunto()" (ngModelChange)="asunto.set($event)" [disabled]="enviando()" />
          </div>

          <div class="campo">
            <label for="desc">Descripción</label>
            <textarea id="desc" class="textarea" maxlength="2000"
                      placeholder="Detalle, oficialía, municipio, número de acta, etc."
                      [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" [disabled]="enviando()"></textarea>
          </div>

          <div class="campo" style="margin-bottom:0">
            <label>Documentos (PDF) *</label>
            <div class="soltar" [class.activo]="arrastrando()"
                 (dragover)="onDragOver($event)" (dragleave)="arrastrando.set(false)" (drop)="onDrop($event)"
                 (click)="entrada.click()">
              <input #entrada type="file" accept="application/pdf" multiple hidden
                     (change)="onSeleccion($event)" />
              <p class="negrita" style="margin:0">Arrastra los PDF aquí o haz clic para elegir</p>
              <p class="ayuda" style="margin:0.25rem 0 0">Solo archivos PDF, máximo {{ maxMb }} MB cada uno.</p>
            </div>

            @if (archivos().length > 0) {
              <ul class="lista-arch">
                @for (a of archivos(); track a.file.name; let i = $index) {
                  <li [class.malo]="a.error">
                    <span class="ico">PDF</span>
                    <span class="crece">
                      <span class="negrita pequeno">{{ a.file.name }}</span>
                      @if (a.error) { <span class="pequeno" style="color:var(--error)"> — {{ a.error }}</span> }
                      @else { <span class="silencio pequeno"> — {{ tamano(a.file.size) }}</span> }
                    </span>
                    <button class="btn btn-fantasma btn-sm" (click)="quitar(i)" [disabled]="enviando()">Quitar</button>
                  </li>
                }
              </ul>
            }
          </div>
        </div>

        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <span class="silencio pequeno">{{ validos().length }} documento(s) listo(s)</span>
          <div class="fila" style="gap:0.5rem">
            <button class="btn btn-neutro" (click)="volver()" [disabled]="enviando()">Cancelar</button>
            <button class="btn btn-primario" (click)="guardar()" [disabled]="enviando() || !puedeGuardar()">
              @if (enviando()) { <span class="spinner"></span> Guardando… }
              @else { Registrar ticket }
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .soltar {
      border: 2px dashed var(--gris-300); border-radius: var(--radio);
      padding: 1.5rem; text-align: center; cursor: pointer; transition: border-color 0.15s, background 0.15s;
    }
    .soltar:hover, .soltar.activo { border-color: var(--azul-500); background: var(--azul-050); }
    .lista-arch { list-style: none; margin: 0.85rem 0 0; padding: 0; display: flex; flex-direction: column; gap: 0.4rem; }
    .lista-arch li { display: flex; align-items: center; gap: 0.7rem; padding: 0.55rem 0.7rem; border: var(--linea); border-radius: var(--radio-sm); background: var(--gris-050); }
    .lista-arch li.malo { border-color: #f6cccc; background: var(--error-bg); }
    .ico { font-size: 0.68rem; font-weight: 800; color: var(--error); background: #fff; border: 1px solid #f0c9c9; padding: 0.2rem 0.4rem; border-radius: 4px; }
  `,
})
export class NuevoTicket implements OnInit {
  protected readonly maxMb = MAX_MB;
  protected tipos = signal<TipoTramite[]>([]);
  protected tipoId = signal<number | null>(null);
  protected asunto = signal('');
  protected descripcion = signal('');
  protected archivos = signal<ArchivoSel[]>([]);
  protected enviando = signal(false);
  protected arrastrando = signal(false);
  protected error = signal('');

  constructor(
    private ticketsSrv: TicketsService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.ticketsSrv.tipos().subscribe({
      next: (resp) => {
        if (resp.ok && resp.data) this.tipos.set(resp.data.filter((t) => t.activo));
        this.cdr.detectChanges();
      },
      error: () => {
        this.error.set('No se pudieron cargar los tipos de trámite.');
        this.cdr.detectChanges();
      },
    });
  }

  validos(): ArchivoSel[] {
    return this.archivos().filter((a) => !a.error);
  }

  puedeGuardar(): boolean {
    return this.tipoId() !== null && this.asunto().trim().length > 0 && this.validos().length > 0;
  }

  tamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(true);
  }

  onDrop(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(false);
    if (ev.dataTransfer?.files) this.agregar(ev.dataTransfer.files);
  }

  onSeleccion(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    if (input.files) this.agregar(input.files);
    input.value = '';
  }

  quitar(i: number): void {
    this.archivos.update((lista) => lista.filter((_, idx) => idx !== i));
  }

  private agregar(files: FileList): void {
    const nuevos: ArchivoSel[] = [];
    const existentes = new Set(this.archivos().map((a) => a.file.name + a.file.size));
    for (const file of Array.from(files)) {
      if (existentes.has(file.name + file.size)) continue;
      let error: string | undefined;
      const esPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!esPdf) error = 'No es un PDF';
      else if (file.size > MAX_MB * 1024 * 1024) error = `Supera ${MAX_MB} MB`;
      nuevos.push({ file, error });
    }
    this.archivos.update((lista) => [...lista, ...nuevos]);
  }

  guardar(): void {
    if (!this.puedeGuardar() || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    this.ticketsSrv
      .crear({
        tipoId: this.tipoId()!,
        asunto: this.asunto().trim(),
        descripcion: this.descripcion().trim(),
        archivos: this.validos().map((a) => a.file),
      })
      .subscribe({
        next: (resp) => {
          this.enviando.set(false);
          if (resp.ok && resp.data) {
            this.router.navigate(['/tickets', resp.data.id]);
          } else {
            this.error.set(resp.error?.message ?? 'No se pudo registrar el ticket.');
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

  volver(): void {
    this.router.navigate(['/tickets']);
  }
}