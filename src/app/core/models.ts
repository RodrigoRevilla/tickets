export interface ApiEnvelope<T> {
  ok: boolean;
  data: T | null;
  error: ApiError | null;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Rol = 'oficialia' | 'admin';

export interface Usuario {
  id: number;
  usuario: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
  debeCambiarPassword: boolean;
  oficialiaId: number | null;
  oficialiaNombre: string;
  creadoEn: string;
}

export interface TipoTramite {
  id: number;
  clave: string;
  nombre: string;
  activo: boolean;
}

export type EstadoTicket = 'abierto' | 'en_revision' | 'en_correccion' | 'cerrado';

export const ESTADOS: { valor: EstadoTicket; etiqueta: string }[] = [
  { valor: 'abierto', etiqueta: 'Abierto' },
  { valor: 'en_revision', etiqueta: 'En revisión' },
  { valor: 'en_correccion', etiqueta: 'En corrección' },
  { valor: 'cerrado', etiqueta: 'Cerrado' },
];

export interface Ticket {
  id: number;
  folio: string;
  tipoId: number;
  tipoNombre: string;
  asunto: string;
  descripcion: string;
  estado: EstadoTicket;
  creadoPorId: number;
  creadoPorNombre: string;
  oficialiaId: number | null;
  oficialiaNombre: string;
  creadoEn: string;
  actualizadoEn: string;
  totalArchivos: number;
}

export interface Archivo {
  id: number;
  ticketId: number;
  nombreOriginal: string;
  tamano: number;
  sha256: string;
  subidoPorNombre: string;
  creadoEn: string;
}

export interface BitacoraEntrada {
  id: number;
  ticketId: number;
  usuarioNombre: string;
  accion: string;
  detalle: string;
  creadoEn: string;
}

export interface TicketDetalle {
  ticket: Ticket;
  archivos: Archivo[];
  bitacora: BitacoraEntrada[];
}

export interface LoginRespuesta {
  token: string;
  usuario: Usuario;
}

export interface Paginado<T> {
  items: T[];
  total: number;
  pagina: number;
  porPagina: number;
}

export interface FiltrosTicket {
  q?: string;
  tipoId?: number | null;
  estado?: EstadoTicket | null;
  oficialiaId?: number | null;
  pagina?: number;
  porPagina?: number;
}

export interface UsuarioNuevo {
  usuario: Usuario;
  passwordGenerada: string;
}

export interface PasswordGenerada {
  passwordGenerada: string;
}

export interface Oficialia {
  id: number;
  nombre: string;
  activo: boolean;
  creadoEn: string;
}