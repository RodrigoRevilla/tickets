import { Component, signal, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="marco">
      <div class="card panel">
        <div class="marca">
          <div class="escudo">RC</div>
          <div>
            <h1>Control de Tickets</h1>
            <p class="silencio pequeno">Registro Civil del Estado de Oaxaca</p>
          </div>
        </div>

        @if (error()) {
          <div class="aviso aviso-error" role="alert">{{ error() }}</div>
        }

        <div class="campo">
          <label for="usuario">Usuario</label>
          <input id="usuario" class="input" type="text" autocomplete="username"
                 [ngModel]="usuario()" (ngModelChange)="usuario.set($event)"
                 (keyup.enter)="entrar()" [disabled]="cargando()" />
        </div>

        <div class="campo">
          <label for="password">Contraseña</label>
          <input id="password" class="input" type="password" autocomplete="current-password"
                 [ngModel]="password()" (ngModelChange)="password.set($event)"
                 (keyup.enter)="entrar()" [disabled]="cargando()" />
        </div>

        <button class="btn btn-primario" style="width:100%; justify-content:center"
                (click)="entrar()" [disabled]="cargando()">
          @if (cargando()) { <span class="spinner"></span> Ingresando… }
          @else { Ingresar }
        </button>
      </div>
      <p class="pie silencio pequeno centrado">Acceso restringido a personal autorizado.</p>
    </div>
  `,
  styles: `
    .marco {
      min-height: 100dvh;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 1rem; padding: 1.5rem;
      background: linear-gradient(160deg, var(--azul-900), var(--azul-700) 55%, var(--azul-600));
    }
    .panel { width: 100%; max-width: 380px; padding: 1.75rem; }
    .marca { display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.5rem; }
    .marca h1 { font-size: 1.15rem; margin: 0; }
    .escudo {
      width: 46px; height: 46px; flex: none; border-radius: 10px;
      background: var(--azul-600); color: #fff; font-weight: 800; letter-spacing: 0.03em;
      display: grid; place-items: center; font-size: 1.05rem;
    }
    .pie { color: #cfe0ef; }
  `,
})
export class Login {
  protected usuario = signal('');
  protected password = signal('');
  protected cargando = signal(false);
  protected error = signal('');

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  entrar(): void {
    if (this.cargando()) return;
    if (!this.usuario().trim() || !this.password()) {
      this.error.set('Ingresa tu usuario y contraseña.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.auth.login(this.usuario().trim(), this.password()).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok) {
          if (this.auth.usuario()?.debeCambiarPassword) {
            this.router.navigate(['/mi-cuenta'], { queryParams: { forzado: 1 } });
          } else {
            this.router.navigate(['/tickets']);
          }
        } else {
          this.error.set(resp.error?.message ?? 'No se pudo iniciar sesión.');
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