import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { OficialiasService } from '../../core/oficialias';
import { Oficialia } from '../../core/models';

@Component({
  selector: 'app-oficialias',
  imports: [FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fila-entre" style="margin-bottom:1.25rem">
      <div>
        <h2 style="margin-bottom:0.15rem">Oficialías</h2>
        <p class="silencio pequeno" style="margin:0">Grupos de trabajo. Cada oficialía comparte sus tickets entre sus oficiales.</p>
      </div>
      <button class="btn btn-primario" (click)="mostrarAlta.set(true)">+ Nueva oficialía</button>
    </div>

    @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }

    @if (mostrarAlta()) {
      <div class="card" style="margin-bottom:1.25rem">
        <div class="card-cuerpo fila" style="gap:1rem; align-items:flex-end">
          <div class="campo crece" style="margin:0">
            <label for="nombre">Nombre de la oficialía</label>
            <input id="nombre" class="input" placeholder="p. ej. Oficialía 01 Centro"
                   [ngModel]="nombre()" (ngModelChange)="nombre.set($event)" (keyup.enter)="crear()" [disabled]="creando()" />
          </div>
          <button class="btn btn-neutro" (click)="cancelar()" [disabled]="creando()">Cancelar</button>
          <button class="btn btn-primario" (click)="crear()" [disabled]="creando() || !nombre().trim()">
            @if (creando()) { <span class="spinner"></span> Creando… }
            @else { Crear }
          </button>
        </div>
      </div>
    }

    <div class="card">
      @if (cargando()) {
        <div class="vacio"><span class="spinner" style="border-color:var(--gris-300); border-top-color:var(--azul-600)"></span></div>
      } @else if (oficialias().length === 0) {
        <div class="vacio">Aún no hay oficialías. Crea la primera para asignarla a los usuarios.</div>
      } @else {
        <table class="tabla">
          <thead><tr><th>Oficialía</th><th style="width:120px">Estado</th><th style="width:160px">Creada</th></tr></thead>
          <tbody>
            @for (o of oficialias(); track o.id) {
              <tr style="cursor:default">
                <td class="negrita">{{ o.nombre }}</td>
                <td>
                  @if (o.activo) { <span class="badge badge-resuelto">Activa</span> }
                  @else { <span class="badge badge-cerrado">Inactiva</span> }
                </td>
                <td class="pequeno silencio">{{ o.creadoEn | date:'dd/MM/yyyy' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
})
export class Oficialias implements OnInit {
  protected oficialias = signal<Oficialia[]>([]);
  protected cargando = signal(true);
  protected error = signal('');
  protected mostrarAlta = signal(false);
  protected nombre = signal('');
  protected creando = signal(false);

  constructor(
    private oficialiasSrv: OficialiasService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cancelar(): void {
    this.mostrarAlta.set(false);
    this.nombre.set('');
  }

  private cargar(): void {
    this.cargando.set(true);
    this.oficialiasSrv.listar().subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.data) this.oficialias.set(resp.data);
        else this.error.set(resp.error?.message ?? 'No se pudieron cargar las oficialías.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }

  crear(): void {
    if (!this.nombre().trim() || this.creando()) return;
    this.creando.set(true);
    this.error.set('');
    this.oficialiasSrv.crear(this.nombre().trim()).subscribe({
      next: (resp) => {
        this.creando.set(false);
        if (resp.ok) {
          this.cancelar();
          this.cargar();
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo crear la oficialía.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.creando.set(false);
        this.error.set(err?.error?.error?.message ?? 'No hay conexión con el servidor.');
        this.cdr.detectChanges();
      },
    });
  }
}