import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit, OnDestroy, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { interval, merge, fromEvent, EMPTY, Subscription } from 'rxjs';
import { filter, switchMap, catchError } from 'rxjs/operators';
import { TicketsService } from '../../core/tickets';
import { UsuariosService } from '../../core/usuarios';
import { AuthService } from '../../core/auth';
import { Ticket, Archivo, BitacoraEntrada, Comentario, Usuario, EstadoTicket, ESTADOS } from '../../core/models';

const POLL_MS = 15000;
const MAX_MB = 15;

@Component({
  selector: 'app-ticket-detalle',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn btn-fantasma btn-sm" (click)="volver()" style="margin-bottom:0.75rem">← Tickets</a>

    @if (avisoArchivo()) {
      <div class="aviso-grande">
        <span class="aviso-grande-ico">⚠</span>
        <span>{{ avisoArchivo() }}</span>
        <button class="aviso-grande-x" (click)="avisoArchivo.set('')">✕</button>
      </div>
    }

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
          <p style="margin:0.35rem 0 0; font-size:1.05rem">{{ t.tipoNombre }}</p>
          <p class="silencio pequeno" style="margin:0.15rem 0 0">
            Creado por {{ t.creadoPorNombre }} · {{ t.creadoEn | date:'dd/MM/yyyy HH:mm' }}
            @if (t.oficialiaNombre) { · {{ t.oficialiaNombre }} }
          </p>
        </div>
      </div>

      @if (t.estado === 'cerrado') {
        <div class="aviso aviso-info" style="margin-bottom:1.25rem">
          Este oficio está <strong>cerrado</strong>. Queda como registro definitivo y no puede editarse ni cambiar de estado.
        </div>
      }

      @if (t.estado === 'en_correccion' && t.motivoCorreccion) {
        <div class="panel-error">
          <div class="panel-error-cab"><span class="panel-error-ico">⚠</span> Este oficio necesita corrección</div>
          <p class="panel-error-txt">{{ t.motivoCorreccion }}</p>
        </div>
      }

      <div class="rejilla">
        <div class="espaciado">
          @if (enCorreccion(t)) {
            <div class="card" style="border-color:var(--correccion-bg)">
              <div class="card-titulo"><h4 style="margin:0">Corrección del oficio</h4></div>
              <div class="card-cuerpo">
                @if (t.cadenasRequeridas >= 1) {
                  <div class="campo" style="margin-bottom:0.75rem">
                    <label for="ecad1">{{ t.cadenasRequeridas === 2 ? 'Cadena 1' : 'Cadena' }}</label>
                    <input id="ecad1" class="input mono" type="text" inputmode="numeric" maxlength="20"
                           [ngModel]="editCadena1()" (ngModelChange)="editCadena1.set(soloDigitos($event))" [disabled]="guardandoTexto()" />
                    @if (editCadena1() && !cadenaOk(editCadena1())) {
                      <span class="ayuda" style="color:var(--error)">20 dígitos ({{ editCadena1().length }}/20).</span>
                    }
                  </div>
                }
                @if (t.cadenasRequeridas === 2) {
                  <div class="campo" style="margin-bottom:0.75rem">
                    <label for="ecad2">Cadena 2</label>
                    <input id="ecad2" class="input mono" type="text" inputmode="numeric" maxlength="20"
                           [ngModel]="editCadena2()" (ngModelChange)="editCadena2.set(soloDigitos($event))" [disabled]="guardandoTexto()" />
                    @if (editCadena2() && !cadenaOk(editCadena2())) {
                      <span class="ayuda" style="color:var(--error)">20 dígitos ({{ editCadena2().length }}/20).</span>
                    }
                  </div>
                }
                <button class="btn btn-primario" (click)="guardarTexto()" [disabled]="guardandoTexto() || !cadenasEdicionOk(t)">
                  @if (guardandoTexto()) { <span class="spinner"></span> Guardando… }
                  @else { Guardar corrección }
                </button>
              </div>
            </div>
          } @else if (t.cadenasRequeridas >= 1) {
            <div class="card"><div class="card-titulo"><h4 style="margin:0">{{ t.cadenasRequeridas === 2 ? 'Cadenas' : 'Cadena' }}</h4></div>
              <div class="card-cuerpo">
                <div class="dato"><span class="silencio">{{ t.cadenasRequeridas === 2 ? 'Cadena 1' : 'Cadena' }}</span><span class="mono negrita">{{ t.cadena1 || '—' }}</span></div>
                @if (t.cadenasRequeridas === 2) {
                  <div class="dato"><span class="silencio">Cadena 2</span><span class="mono negrita">{{ t.cadena2 || '—' }}</span></div>
                }
              </div></div>
          }

          <div class="card">
            <div class="card-titulo fila-entre">
              <h4 style="margin:0">Documentos ({{ archivos().length }})</h4>
              @if (t.estado !== 'cerrado') {
                <button class="btn btn-neutro btn-sm" (click)="entrada.click()" [disabled]="subiendo()">
                  @if (subiendo()) { <span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span> Subiendo… }
                  @else { + Agregar PDF }
                </button>
                <input #entrada type="file" accept="application/pdf" hidden (change)="onArchivos($event)" />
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
            <div class="card-titulo fila-entre">
              <h4 style="margin:0">Conversación</h4>
              <span class="punto-vivo" title="Se actualiza automáticamente"></span>
            </div>
            <div class="card-cuerpo">
              <div class="chat">
                @if (comentarios().length === 0) {
                  <p class="silencio pequeno" style="margin:0">Aún no hay mensajes en este oficio.</p>
                } @else {
                  @for (c of comentarios(); track c.id) {
                    <div class="msg" [class.mio]="esMio(c)">
                      <div class="burbuja">
                        <div class="msg-meta">
                          <span class="negrita">{{ c.usuarioNombre }}</span>
                          <span class="rol">{{ c.usuarioRol === 'admin' ? 'Admin' : 'Oficialía' }}</span>
                          <span class="silencio">{{ c.creadoEn | date:'dd/MM/yy HH:mm' }}</span>
                        </div>
                        <div class="msg-cuerpo">{{ c.cuerpo }}</div>
                      </div>
                    </div>
                  }
                }
              </div>

              @if (t.estado !== 'cerrado') {
                <div class="chat-entrada">
                  <textarea class="textarea" style="min-height:52px" placeholder="Escribe un mensaje…" maxlength="2000"
                            [ngModel]="mensaje()" (ngModelChange)="mensaje.set($event)" [disabled]="enviandoMsg()"></textarea>
                  <button class="btn btn-primario" (click)="enviar()" [disabled]="enviandoMsg() || !mensaje().trim()">
                    @if (enviandoMsg()) { <span class="spinner"></span> }
                    @else { Enviar }
                  </button>
                </div>
              } @else {
                <p class="silencio pequeno" style="margin:0.75rem 0 0">El oficio está cerrado. La conversación queda como historial de solo lectura.</p>
              }
            </div>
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
          <div class="card">
            <div class="card-titulo"><h4 style="margin:0">Atiende</h4></div>
            <div class="card-cuerpo">
              <p style="margin:0 0 0.5rem">
                @if (t.asignadoNombre) { <span class="negrita">{{ t.asignadoNombre }}</span> }
                @else { <span class="silencio">Nadie lo ha tomado aún.</span> }
              </p>
              @if (auth.tieneRol('admin') && t.estado !== 'cerrado') {
                <div class="fila" style="gap:0.5rem; flex-wrap:wrap">
                  @if (t.asignadoA !== auth.usuario()?.id) {
                    <button class="btn btn-primario btn-sm" (click)="asignar(auth.usuario()!.id)" [disabled]="asignando()">Tomar yo</button>
                  }
                  @if (t.asignadoA === auth.usuario()?.id) {
                    <button class="btn btn-neutro btn-sm" (click)="asignar(null)" [disabled]="asignando()">Soltar</button>
                  }
                </div>
                @if (admins().length > 0) {
                  <div class="fila" style="gap:0.5rem; margin-top:0.6rem; align-items:flex-end">
                    <div class="campo" style="margin:0; flex:1">
                      <label for="reasig">Reasignar a</label>
                      <select id="reasig" class="select" [ngModel]="reasignarA()" (ngModelChange)="reasignarA.set($event)" [disabled]="asignando()">
                        <option [ngValue]="null">Elegir…</option>
                        @for (a of admins(); track a.id) { <option [ngValue]="a.id">{{ a.nombre }}</option> }
                      </select>
                    </div>
                    <button class="btn btn-neutro btn-sm" (click)="asignar(reasignarA())" [disabled]="asignando() || !reasignarA()">Asignar</button>
                  </div>
                }
              }
            </div>
          </div>

          @if (auth.tieneRol('admin') && t.estado !== 'cerrado') {
            <div class="card">
              <div class="card-titulo"><h4 style="margin:0">Cambiar estado</h4></div>
              <div class="card-cuerpo">
                @if (t.asignadoA !== auth.usuario()?.id) {
                  <p class="silencio pequeno" style="margin:0">
                    Primero <strong>toma el oficio</strong> (arriba, en «Atiende») para poder cambiar su estado.
                  </p>
                } @else {
                  <div class="campo">
                    <label for="estado">Nuevo estado</label>
                    <select id="estado" class="select" [ngModel]="nuevoEstado()" (ngModelChange)="nuevoEstado.set($event)" [disabled]="guardando()">
                      @for (e of estados; track e.valor) { <option [ngValue]="e.valor">{{ e.etiqueta }}</option> }
                    </select>
                  </div>
                  <div class="campo" style="margin-bottom:0.75rem">
                    <label for="nota">
                      @if (nuevoEstado() === 'en_correccion') {
                        <span style="color:var(--error)">Describe el error (obligatorio)</span>
                      } @else { Nota (opcional) }
                    </label>
                    <textarea id="nota" class="textarea" style="min-height:70px" maxlength="500"
                              placeholder="{{ nuevoEstado() === 'en_correccion' ? 'Explica qué está mal para que lo corrijan…' : '' }}"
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
                }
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

          @if (auth.tieneRol('admin')) {
            <div class="card zona-peligro">
              <div class="card-titulo"><h4 style="margin:0; color:var(--error)">Zona de riesgo</h4></div>
              <div class="card-cuerpo">
                <p class="silencio pequeno" style="margin:0 0 0.6rem">Eliminar es permanente y solo para solicitudes registradas por error.</p>
                <button class="btn btn-peligro" style="width:100%; justify-content:center" (click)="abrirEliminar()">Eliminar oficio</button>
              </div>
            </div>
          }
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

      @if (mostrarEliminar()) {
        <div class="modal-overlay" (click)="cerrarEliminar()">
          <div class="modal-caja" (click)="$event.stopPropagation()">
            <h3 style="margin:0 0 0.35rem; color:var(--error)">Eliminar oficio {{ t.folio }}</h3>
            <p class="silencio pequeno" style="margin:0 0 1rem">Esta acción es permanente: se borrarán el oficio y sus documentos. Quedará un registro de quién lo eliminó y por qué. Completa los tres pasos para continuar.</p>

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
              <textarea id="motivo" class="textarea" style="min-height:70px" maxlength="500" [ngModel]="motivoEliminar()" (ngModelChange)="motivoEliminar.set($event)" [disabled]="eliminando()" placeholder="Ej. solicitud duplicada, capturada por error…"></textarea>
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
    .rejilla { display: grid; grid-template-columns: 1fr 320px; gap: 1.25rem; align-items: start; }
    @media (max-width: 860px) { .rejilla { grid-template-columns: 1fr; } }
    .aviso-grande { display: flex; align-items: center; gap: 0.75rem; background: var(--error); color: #fff; font-size: 1.15rem; font-weight: 700; padding: 1rem 1.2rem; border-radius: var(--radio); margin-bottom: 1rem; box-shadow: var(--sombra-fuerte); }
    .aviso-grande-ico { font-size: 1.6rem; line-height: 1; flex: none; }
    .aviso-grande-x { margin-left: auto; background: transparent; border: 0; color: #fff; font-size: 1.1rem; cursor: pointer; }
    .linea-tiempo { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.9rem; }
    .linea-tiempo li { display: flex; gap: 0.7rem; }
    .punto { width: 9px; height: 9px; border-radius: 50%; background: var(--azul-500); margin-top: 5px; flex: none; box-shadow: 0 0 0 3px var(--azul-050); }
    .dato { display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0; border-bottom: var(--linea); }
    .dato:last-child { border-bottom: none; }
    .panel-error { margin-bottom: 1.25rem; background: #fde7e7; border: 1px solid #f0b4b4; border-left: 6px solid var(--error); border-radius: var(--radio); padding: 1.1rem 1.3rem; }
    .panel-error-cab { display: flex; align-items: center; gap: 0.55rem; font-weight: 800; font-size: 1.15rem; color: #a3161d; margin-bottom: 0.4rem; }
    .panel-error-ico { font-size: 1.35rem; line-height: 1; }
    .panel-error-txt { margin: 0; font-size: 1.05rem; line-height: 1.5; color: #4a1113; white-space: pre-wrap; }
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
    .punto-vivo { width: 8px; height: 8px; border-radius: 50%; background: var(--exito); display: inline-block; box-shadow: 0 0 0 0 rgba(21,128,61,0.5); animation: latido 2s infinite; }
    @keyframes latido { 0% { box-shadow: 0 0 0 0 rgba(21,128,61,0.45); } 70% { box-shadow: 0 0 0 6px rgba(21,128,61,0); } 100% { box-shadow: 0 0 0 0 rgba(21,128,61,0); } }
    .chat { display: flex; flex-direction: column; gap: 0.6rem; max-height: 360px; overflow-y: auto; padding-right: 0.25rem; }
    .msg { display: flex; }
    .msg.mio { justify-content: flex-end; }
    .burbuja { max-width: 78%; background: var(--gris-100); border: var(--linea); border-radius: 12px; padding: 0.5rem 0.7rem; }
    .msg.mio .burbuja { background: var(--azul-050); border-color: #cfdbfa; }
    .msg-meta { display: flex; gap: 0.5rem; align-items: baseline; font-size: 0.72rem; margin-bottom: 0.2rem; flex-wrap: wrap; }
    .msg-meta .rol { color: var(--azul-600); font-weight: 600; }
    .msg-cuerpo { white-space: pre-wrap; font-size: 0.9rem; }
    .chat-entrada { display: flex; gap: 0.5rem; align-items: flex-end; margin-top: 0.75rem; }
    .chat-entrada .textarea { flex: 1; }
  `,
})
export class TicketDetalle implements OnInit, OnDestroy {
  protected ticket = signal<Ticket | null>(null);
  protected archivos = signal<Archivo[]>([]);
  protected bitacora = signal<BitacoraEntrada[]>([]);
  protected comentarios = signal<Comentario[]>([]);
  protected cargando = signal(true);
  protected error = signal('');
  protected avisoArchivo = signal('');

  protected nuevoEstado = signal<EstadoTicket>('abierto');
  protected nota = signal('');
  protected guardando = signal(false);
  protected subiendo = signal(false);

  protected editCadena1 = signal('');
  protected editCadena2 = signal('');
  protected guardandoTexto = signal(false);
  protected reemplazandoId = signal<number | null>(null);

  protected mensaje = signal('');
  protected enviandoMsg = signal(false);

  protected asignando = signal(false);
  protected admins = signal<Usuario[]>([]);
  protected reasignarA = signal<number | null>(null);

  protected visorUrl = signal<SafeResourceUrl | null>(null);
  protected visorNombre = signal('');
  private visorRaw = '';

  protected mostrarEliminar = signal(false);
  protected confirmaPermanente = signal(false);
  protected folioConfirma = signal('');
  protected motivoEliminar = signal('');
  protected eliminando = signal(false);
  protected errorEliminar = signal('');

  protected readonly estados = ESTADOS;
  private id = 0;
  private polling?: Subscription;

  constructor(
    private ruta: ActivatedRoute,
    private router: Router,
    private ticketsSrv: TicketsService,
    private usuariosSrv: UsuariosService,
    protected auth: AuthService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.id = Number(this.ruta.snapshot.paramMap.get('id'));
    this.cargar(true);
    if (this.auth.tieneRol('admin')) {
      this.usuariosSrv.listar().subscribe({
        next: (resp) => {
          if (resp.ok && resp.data) {
            this.admins.set(resp.data.filter((u) => u.rol === 'admin' && u.activo && u.id !== this.auth.usuario()?.id));
          }
          this.cdr.detectChanges();
        },
      });
    }
    this.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
    if (this.visorRaw) URL.revokeObjectURL(this.visorRaw);
  }

  etiquetaEstado(e: EstadoTicket): string {
    return this.estados.find((x) => x.valor === e)?.etiqueta ?? e;
  }

  enCorreccion(t: Ticket): boolean {
    return t.estado === 'en_correccion';
  }

  esMio(c: Comentario): boolean {
    return c.usuarioId === this.auth.usuario()?.id;
  }

  soloDigitos(v: string): string {
    return (v || '').replace(/\D/g, '').slice(0, 20);
  }

  cadenaOk(v: string): boolean {
    return /^[0-9]{20}$/.test(v);
  }

  cadenasEdicionOk(t: Ticket): boolean {
    if (t.cadenasRequeridas >= 1 && !this.cadenaOk(this.editCadena1())) return false;
    if (t.cadenasRequeridas === 2 && !this.cadenaOk(this.editCadena2())) return false;
    return true;
  }

  tamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  private aplicarDetalle(d: { ticket: Ticket; archivos: Archivo[]; bitacora: BitacoraEntrada[]; comentarios: Comentario[] }, inicial: boolean): void {
    this.ticket.set(d.ticket);
    this.archivos.set(d.archivos);
    this.bitacora.set(d.bitacora);
    this.comentarios.set(d.comentarios);
    if (inicial) {
      this.nuevoEstado.set(d.ticket.estado);
      this.editCadena1.set(d.ticket.cadena1);
      this.editCadena2.set(d.ticket.cadena2);
    }
  }

  private cargar(inicial: boolean): void {
    if (inicial) this.cargando.set(true);
    this.ticketsSrv.detalle(this.id).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) this.aplicarDetalle(resp.data, inicial);
        else this.error.set(resp.error?.message ?? 'No se pudo cargar el ticket.');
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
        switchMap(() => this.ticketsSrv.detalle(this.id).pipe(catchError(() => EMPTY))),
      )
      .subscribe((resp) => {
        if (resp.ok && resp.data) {
          this.aplicarDetalle(resp.data, false);
          this.cdr.detectChanges();
        }
      });
  }

  asignar(asignadoA: number | null): void {
    if (this.asignando()) return;
    this.asignando.set(true);
    this.error.set('');
    this.ticketsSrv.asignar(this.id, asignadoA).subscribe({
      next: (resp) => {
        this.asignando.set(false);
        if (resp.ok && resp.data) {
          this.ticket.set(resp.data);
          this.reasignarA.set(null);
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo actualizar la asignación.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.asignando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  enviar(): void {
    if (this.enviandoMsg() || !this.mensaje().trim()) return;
    this.enviandoMsg.set(true);
    this.error.set('');
    this.ticketsSrv.comentar(this.id, this.mensaje().trim()).subscribe({
      next: (resp) => {
        this.enviandoMsg.set(false);
        if (resp.ok && resp.data) {
          this.comentarios.set(resp.data);
          this.mensaje.set('');
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo enviar el mensaje.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoMsg.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  aplicarEstado(t: Ticket): void {
    if (this.guardando() || this.nuevoEstado() === t.estado) return;
    if (t.asignadoA !== this.auth.usuario()?.id) {
      this.error.set('Primero debes tomar el oficio para cambiar su estado.');
      return;
    }
    if (this.nuevoEstado() === 'en_correccion' && !this.nota().trim()) {
      this.error.set('Debes describir el error antes de mandar el oficio a corrección.');
      return;
    }
    this.error.set('');
    this.guardando.set(true);
    this.ticketsSrv.cambiarEstado(this.id, this.nuevoEstado(), this.nota().trim()).subscribe({
      next: (resp) => {
        this.guardando.set(false);
        if (resp.ok) {
          this.nota.set('');
          this.cargar(false);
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
    if (this.guardandoTexto()) return;
    this.guardandoTexto.set(true);
    this.error.set('');
    this.ticketsSrv.editar(this.id, this.editCadena1(), this.editCadena2()).subscribe({
      next: (resp) => {
        this.guardandoTexto.set(false);
        if (resp.ok) this.cargar(false);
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
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const esPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      this.avisoArchivo.set('El archivo no es un PDF. Solo se permiten archivos PDF.');
      this.cdr.detectChanges();
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      this.avisoArchivo.set(
        `No se puede subir «${file.name}» porque pesa ${this.tamano(file.size)} y el máximo permitido es ${MAX_MB} MB.`,
      );
      this.cdr.detectChanges();
      return;
    }
    this.avisoArchivo.set('');
    this.subiendo.set(true);
    this.error.set('');
    this.ticketsSrv.agregarArchivos(this.id, [file]).subscribe({
      next: (resp) => {
        this.subiendo.set(false);
        if (resp.ok) this.cargar(false);
        else this.avisoArchivo.set(resp.error?.message ?? 'No se pudo subir el archivo.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.subiendo.set(false);
        this.avisoArchivo.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  onReemplazo(ev: Event, a: Archivo): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      this.avisoArchivo.set('El archivo no es un PDF. Solo se permiten archivos PDF.');
      this.cdr.detectChanges();
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      this.avisoArchivo.set(
        `No se puede subir «${file.name}» porque pesa ${this.tamano(file.size)} y el máximo permitido es ${MAX_MB} MB.`,
      );
      this.cdr.detectChanges();
      return;
    }
    this.avisoArchivo.set('');
    this.reemplazandoId.set(a.id);
    this.error.set('');
    this.ticketsSrv.reemplazarArchivo(this.id, a.id, file).subscribe({
      next: (resp) => {
        this.reemplazandoId.set(null);
        if (resp.ok) this.cargar(false);
        else this.avisoArchivo.set(resp.error?.message ?? 'No se pudo reemplazar el documento.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.reemplazandoId.set(null);
        this.avisoArchivo.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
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

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.visorUrl()) {
      this.cerrarVisor();
    } else if (this.mostrarEliminar()) {
      this.cerrarEliminar();
    }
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
    this.ticketsSrv.eliminar(this.id, this.folioConfirma().trim(), this.motivoEliminar().trim()).subscribe({
      next: (resp) => {
        this.eliminando.set(false);
        if (resp.ok) {
          this.mostrarEliminar.set(false);
          this.router.navigate(['/tickets']);
        } else {
          this.errorEliminar.set(resp.error?.message ?? 'No se pudo eliminar el oficio.');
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
    this.router.navigate(['/tickets']);
  }
}