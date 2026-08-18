import { Routes } from '@angular/router';
import { authGuard, rolGuard } from './core/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    loadComponent: () => import('./pages/shell/shell').then((m) => m.Shell),
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tickets' },
      {
        path: 'tickets',
        loadComponent: () => import('./pages/tickets/tickets').then((m) => m.Tickets),
      },
      {
        path: 'tickets/nuevo',
        loadComponent: () =>
          import('./pages/nuevo-ticket/nuevo-ticket').then((m) => m.NuevoTicket),
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./pages/ticket-detalle/ticket-detalle').then((m) => m.TicketDetalle),
      },
      {
        path: 'mi-cuenta',
        loadComponent: () => import('./pages/mi-cuenta/mi-cuenta').then((m) => m.MiCuenta),
      },
      {
        path: 'oficialias',
        loadComponent: () => import('./pages/oficialias/oficialias').then((m) => m.Oficialias),
        canActivate: [rolGuard(['admin'])],
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./pages/usuarios/usuarios').then((m) => m.Usuarios),
        canActivate: [rolGuard(['admin'])],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];