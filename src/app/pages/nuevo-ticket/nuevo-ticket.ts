import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TicketsService } from '../../core/tickets';
import { TipoTramite } from '../../core/models';

interface ArchivoSel {
  file: File;
}

const MAX_MB = 15;

@Component({
  selector: 'app-nuevo-ticket',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="max-width:760px; margin:0 auto">
      <a class="btn btn-fantasma btn-sm" (click)="volver()" style="margin-bottom:0.75rem">← Volver</a>
      <h2>Nuevo ticket</h2>
      <p class="silencio pequeno" style="margin-top:-0.25rem">Registra un trámite y adjunta su documento PDF.</p>

      @if (avisoGrande()) {
        <div class="aviso-grande">
          <span class="aviso-grande-ico">⚠</span>
          <span>{{ avisoGrande() }}</span>
        </div>
      }

      @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

      <div class="card">
        <div class="card-cuerpo">
          <div class="campo">
            <label for="tipo">Tipo de trámite *</label>
            <select id="tipo" class="select" [ngModel]="tipoId()" (ngModelChange)="onTipo($event)" [disabled]="enviando()">
              <option [ngValue]="null" disabled>Selecciona…</option>
              @for (g of grupos(); track g.clave) {
                <optgroup [label]="g.etiqueta">
                  @for (t of g.tipos; track t.id) {
                    <option [ngValue]="t.id">{{ t.nombre }}</option>
                  }
                </optgroup>
              }
            </select>
          </div>

          @if (tipoSel(); as t) {
            <div class="panel-req">
              <div class="panel-req-cab">
                <span class="panel-req-ico">📋</span>
                <span>Requisitos para este trámite</span>
              </div>
              @if (t.asuntoSugerido) {
                <p class="panel-req-asunto">
                  <span class="silencio pequeno">Asunto del oficio:</span><br />
                  <span class="negrita">«{{ t.asuntoSugerido }}»</span>
                </p>
              }
              @if (t.requisitos.length > 0) {
                <ul class="panel-req-lista">
                  @for (r of t.requisitos; track r) { <li>{{ r }}</li> }
                </ul>
              } @else {
                <p class="silencio pequeno" style="margin:0">Adjunta el documento PDF que ampara el trámite.</p>
              }
              <p class="panel-req-nota">
                Todas las fotocopias simples y certificadas las solicita el oficial donde se inició el
                trámite, ante las oficialías que correspondan, sin costo alguno.
              </p>
            </div>
          }

          @if (cadenasReq() >= 1) {
            <div class="campo">
              <label for="cad1">{{ cadenasReq() === 2 ? 'Cadena 1 *' : 'Cadena *' }}</label>
              <input id="cad1" class="input mono" type="text" inputmode="numeric" maxlength="20"
                     placeholder="20 dígitos"
                     [ngModel]="cadena1()" (ngModelChange)="cadena1.set(soloDigitos($event))" [disabled]="enviando()" />
              @if (cadena1() && !cadenaOk(cadena1())) {
                <span class="ayuda" style="color:var(--error)">Debe tener exactamente 20 dígitos ({{ cadena1().length }}/20).</span>
              }
            </div>
          }
          @if (cadenasReq() === 2) {
            <div class="campo">
              <label for="cad2">Cadena 2 *</label>
              <input id="cad2" class="input mono" type="text" inputmode="numeric" maxlength="20"
                     placeholder="20 dígitos"
                     [ngModel]="cadena2()" (ngModelChange)="cadena2.set(soloDigitos($event))" [disabled]="enviando()" />
              @if (cadena2() && !cadenaOk(cadena2())) {
                <span class="ayuda" style="color:var(--error)">Debe tener exactamente 20 dígitos ({{ cadena2().length }}/20).</span>
              }
            </div>
          }

          <div class="campo" style="margin-bottom:0">
            <label>Documento (PDF) *</label>
            <div class="soltar" [class.activo]="arrastrando()"
                 (dragover)="onDragOver($event)" (dragleave)="arrastrando.set(false)" (drop)="onDrop($event)"
                 (click)="entrada.click()">
              <input #entrada type="file" accept="application/pdf" hidden
                     (change)="onSeleccion($event)" />
              <p class="negrita" style="margin:0">Arrastra el PDF aquí o haz clic para elegir</p>
              <p class="ayuda" style="margin:0.25rem 0 0">Un solo archivo PDF, máximo {{ maxMb }} MB.</p>
            </div>

            @if (archivos().length > 0) {
              <ul class="lista-arch">
                @for (a of archivos(); track a.file.name; let i = $index) {
                  <li>
                    <span class="ico">PDF</span>
                    <span class="crece">
                      <span class="negrita pequeno">{{ a.file.name }}</span>
                      <span class="silencio pequeno"> — {{ tamano(a.file.size) }}</span>
                    </span>
                    <button class="btn btn-fantasma btn-sm" (click)="quitar(i)" [disabled]="enviando()">Quitar</button>
                  </li>
                }
              </ul>
            }
          </div>
        </div>

        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <span class="silencio pequeno">{{ archivos().length }} documento listo</span>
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
    .aviso-grande {
      display: flex; align-items: center; gap: 0.75rem;
      background: var(--error); color: #fff;
      font-size: 1.15rem; font-weight: 700;
      padding: 1rem 1.2rem; border-radius: var(--radio);
      margin-bottom: 1rem; box-shadow: var(--sombra-fuerte);
    }
    .aviso-grande-ico { font-size: 1.6rem; line-height: 1; flex: none; }
    .soltar {
      border: 2px dashed var(--gris-300); border-radius: var(--radio);
      padding: 1.5rem; text-align: center; cursor: pointer; transition: border-color 0.15s, background 0.15s;
    }
    .soltar:hover, .soltar.activo { border-color: var(--azul-500); background: var(--azul-050); }
    .lista-arch { list-style: none; margin: 0.85rem 0 0; padding: 0; display: flex; flex-direction: column; gap: 0.4rem; }
    .lista-arch li { display: flex; align-items: center; gap: 0.7rem; padding: 0.55rem 0.7rem; border: var(--linea); border-radius: var(--radio-sm); background: var(--gris-050); }
    .ico { font-size: 0.68rem; font-weight: 800; color: var(--error); background: #fff; border: 1px solid #f0c9c9; padding: 0.2rem 0.4rem; border-radius: 4px; }
    .panel-req {
      margin: 0 0 1rem; border: 1px solid var(--guinda-200, #e3c9cf);
      border-left: 4px solid var(--guinda, #611232);
      background: var(--guinda-050, #faf4f5); border-radius: var(--radio-sm);
      padding: 0.9rem 1rem;
    }
    .panel-req-cab { display: flex; align-items: center; gap: 0.5rem; font-weight: 800; color: var(--guinda, #611232); margin-bottom: 0.6rem; }
    .panel-req-ico { font-size: 1.05rem; line-height: 1; }
    .panel-req-asunto { margin: 0 0 0.6rem; line-height: 1.35; }
    .panel-req-lista { margin: 0; padding-left: 1.15rem; display: flex; flex-direction: column; gap: 0.35rem; }
    .panel-req-lista li { line-height: 1.4; }
    .panel-req-nota { margin: 0.7rem 0 0; padding-top: 0.6rem; border-top: 1px dashed var(--guinda-200, #e3c9cf); font-size: 0.82rem; color: var(--gris-600, #555); font-style: italic; }
  `,
})
export class NuevoTicket implements OnInit {
  protected readonly maxMb = MAX_MB;
  protected tipos = signal<TipoTramite[]>([]);
  protected tipoId = signal<number | null>(null);
  protected cadena1 = signal('');
  protected cadena2 = signal('');
  protected archivos = signal<ArchivoSel[]>([]);
  protected enviando = signal(false);
  protected arrastrando = signal(false);
  protected error = signal('');
  protected avisoGrande = signal('');

  constructor(
    private ticketsSrv: TicketsService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.ticketsSrv.tipos().subscribe({
      next: (resp) => {
        if (resp.ok && resp.data) {
          this.tipos.set(resp.data.filter((t) => t.activo && t.area === 'normal'));
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.error.set('No se pudieron cargar los tipos de trámite.');
        this.cdr.detectChanges();
      },
    });
  }

  private readonly etiquetasCat: Record<string, string> = {
    registros: 'Trámites de registros',
    cuentas: 'Cuentas y oficialías',
  };

  grupos(): { clave: string; etiqueta: string; tipos: TipoTramite[] }[] {
    const orden = ['registros', 'cuentas'];
    const mapa = new Map<string, TipoTramite[]>();
    for (const t of this.tipos()) {
      const cat = t.categoria || 'registros';
      if (!mapa.has(cat)) mapa.set(cat, []);
      mapa.get(cat)!.push(t);
    }
    const claves = [...mapa.keys()].sort(
      (a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99),
    );
    return claves.map((clave) => ({
      clave,
      etiqueta: this.etiquetasCat[clave] ?? clave,
      tipos: mapa.get(clave)!,
    }));
  }

  tipoSel(): TipoTramite | undefined {
    return this.tipos().find((x) => x.id === this.tipoId());
  }

  onTipo(id: number): void {
    this.tipoId.set(id);
    const req = this.cadenasReq();
    if (req < 2) this.cadena2.set('');
    if (req < 1) this.cadena1.set('');
  }

  cadenasReq(): number {
    const t = this.tipoSel();
    return t ? t.cadenasRequeridas : 0;
  }

  soloDigitos(v: string): string {
    return (v || '').replace(/\D/g, '').slice(0, 20);
  }

  cadenaOk(v: string): boolean {
    return /^[0-9]{20}$/.test(v);
  }

  private cadenasValidas(): boolean {
    const req = this.cadenasReq();
    if (req >= 1 && !this.cadenaOk(this.cadena1())) return false;
    if (req === 2 && !this.cadenaOk(this.cadena2())) return false;
    return true;
  }

  puedeGuardar(): boolean {
    return this.tipoId() !== null && this.archivos().length === 1 && this.cadenasValidas();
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
    const file = files[0];
    if (!file) return;
    const esPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      this.archivos.set([]);
      this.avisoGrande.set('El archivo no es un PDF. Solo se permiten archivos PDF.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      this.archivos.set([]);
      this.avisoGrande.set(
        `No se puede subir «${file.name}» porque pesa ${this.tamano(file.size)} y el máximo permitido es ${MAX_MB} MB.`,
      );
      return;
    }
    this.avisoGrande.set('');
    this.archivos.set([{ file }]);
  }

  guardar(): void {
    if (!this.puedeGuardar() || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    this.ticketsSrv
      .crear({
        tipoId: this.tipoId()!,
        cadena1: this.cadena1(),
        cadena2: this.cadena2(),
        archivos: this.archivos().map((a) => a.file),
      })
      .subscribe({
        next: (resp) => {
          this.enviando.set(false);
          if (resp.ok && resp.data) {
            this.router.navigate(['/tickets', resp.data.id]);
          } else if (resp.error?.code === 'documento_invalido') {
            this.avisoGrande.set(resp.error.message);
          } else {
            this.error.set(resp.error?.message ?? 'No se pudo registrar el ticket.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.enviando.set(false);
          const e = err?.error?.error;
          if (e?.code === 'documento_invalido') {
            this.avisoGrande.set(e.message);
          } else {
            this.error.set(e?.message ?? 'No hay conexión con el servidor.');
          }
          this.cdr.detectChanges();
        },
      });
  }

  volver(): void {
    this.router.navigate(['/tickets']);
  }
}