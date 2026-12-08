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
        canActivate: [rolGuard(['admin', 'oficialia'])],
      },
      {
        path: 'tickets/nuevo',
        loadComponent: () =>
          import('./pages/nuevo-ticket/nuevo-ticket').then((m) => m.NuevoTicket),
      },
      {
        path: 'atendidos',
        loadComponent: () => import('./pages/atendidos/atendidos').then((m) => m.Atendidos),
        canActivate: [rolGuard(['admin', 'oficialia'])],
      },
      {
        path: 'entrega',
        loadComponent: () => import('./pages/entrega/entrega').then((m) => m.Entrega),
        canActivate: [rolGuard(['admin'])],
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./pages/ticket-detalle/ticket-detalle').then((m) => m.TicketDetalle),
      },
      {
        path: 'curp',
        loadComponent: () => import('./pages/curp-lista/curp-lista').then((m) => m.CurpLista),
        canActivate: [rolGuard(['admin', 'curp', 'oficialia'])],
      },
      {
        path: 'curp/nuevo',
        loadComponent: () => import('./pages/nuevo-curp/nuevo-curp').then((m) => m.NuevoCurp),
        canActivate: [rolGuard(['oficialia', 'curp'])],
      },
      {
        path: 'curp/:id',
        loadComponent: () => import('./pages/curp-detalle/curp-detalle').then((m) => m.CurpDetalle),
        canActivate: [rolGuard(['admin', 'curp', 'oficialia'])],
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
        path: 'auditoria',
        loadComponent: () => import('./pages/auditoria/auditoria').then((m) => m.Auditoria),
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