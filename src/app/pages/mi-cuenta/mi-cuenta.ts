import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UsuariosService } from '../../core/usuarios';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-mi-cuenta',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="max-width:520px; margin:0 auto">
      <h2>Mi cuenta</h2>
      <p class="silencio pequeno" style="margin-top:-0.25rem">{{ auth.usuario()?.nombre }} · {{ auth.usuario()?.usuario }}</p>

      @if (forzado()) {
        <div class="aviso aviso-info" style="margin-bottom:1rem">
          Por seguridad debes cambiar tu contraseña temporal antes de continuar.
        </div>
      }
      @if (error()) { <div class="aviso aviso-error" style="margin-bottom:1rem">{{ error() }}</div> }
      @if (exito()) { <div class="aviso aviso-exito" style="margin-bottom:1rem">Contraseña actualizada.</div> }

      <div class="card">
        <div class="card-titulo"><h4 style="margin:0">Cambiar contraseña</h4></div>
        <div class="card-cuerpo">
          <div class="campo">
            <label for="actual">Contraseña actual</label>
            <input id="actual" class="input" type="password" autocomplete="current-password"
                   [ngModel]="actual()" (ngModelChange)="actual.set($event)" [disabled]="enviando()" />
          </div>
          <div class="campo">
            <label for="nueva">Nueva contraseña</label>
            <input id="nueva" class="input" type="password" autocomplete="new-password"
                   [ngModel]="nueva()" (ngModelChange)="nueva.set($event)" [disabled]="enviando()" />
            <p class="ayuda">Mínimo 8 caracteres.</p>
          </div>
          <div class="campo" style="margin-bottom:0">
            <label for="confirmar">Confirmar nueva contraseña</label>
            <input id="confirmar" class="input" type="password" autocomplete="new-password"
                   [ngModel]="confirmar()" (ngModelChange)="confirmar.set($event)" [disabled]="enviando()" />
          </div>
        </div>
        <div class="fila-entre card-cuerpo" style="border-top:var(--linea)">
          <span></span>
          <button class="btn btn-primario" (click)="guardar()" [disabled]="enviando() || !puede()">
            @if (enviando()) { <span class="spinner"></span> Guardando… }
            @else { Cambiar contraseña }
          </button>
        </div>
      </div>
    </div>
  `,
})
export class MiCuenta implements OnInit {
  protected actual = signal('');
  protected nueva = signal('');
  protected confirmar = signal('');
  protected enviando = signal(false);
  protected error = signal('');
  protected exito = signal(false);
  protected forzado = signal(false);

  constructor(
    protected auth: AuthService,
    private usuarios: UsuariosService,
    private ruta: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.forzado.set(this.ruta.snapshot.queryParamMap.get('forzado') === '1');
  }

  puede(): boolean {
    return this.actual().length > 0 && this.nueva().length >= 8 && this.nueva() === this.confirmar();
  }

  guardar(): void {
    if (!this.puede() || this.enviando()) return;
    if (this.nueva() !== this.confirmar()) {
      this.error.set('La confirmación no coincide.');
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    this.exito.set(false);
    this.usuarios.cambiarMiPassword(this.actual(), this.nueva()).subscribe({
      next: (resp) => {
        this.enviando.set(false);
        if (resp.ok) {
          this.exito.set(true);
          this.actual.set('');
          this.nueva.set('');
          this.confirmar.set('');
          if (this.forzado()) {
            this.router.navigate(['/tickets']);
          }
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo cambiar la contraseña.');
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
}