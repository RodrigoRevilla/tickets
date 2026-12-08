export interface ApiEnvelope<T> {
  ok: boolean;
  data: T | null;
  error: ApiError | null;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Rol = 'oficialia' | 'admin' | 'curp';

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
  cadenasRequeridas: number;
  categoria: string;
  area: 'normal' | 'curp';
  asuntoSugerido: string;
  requisitos: string[];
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
  cadena1: string;
  cadena2: string;
  cadenasRequeridas: number;
  estado: EstadoTicket;
  creadoPorId: number;
  creadoPorNombre: string;
  oficialiaId: number | null;
  oficialiaNombre: string;
  asignadoA: number | null;
  asignadoNombre: string;
  area: 'normal' | 'curp';
  curp: string;
  creadoEn: string;
  actualizadoEn: string;
  totalArchivos: number;
  recepcion: 'pendiente' | 'recibido';
  recibidoEn: string | null;
  recibidoPorNombre: string;
  motivoCorreccion: string;
}

export interface GrupoEntrega {
  oficialiaId: number | null;
  oficialiaNombre: string;
  total: number;
  tickets: Ticket[];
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

export interface Comentario {
  id: number;
  ticketId: number;
  usuarioId: number;
  usuarioNombre: string;
  usuarioRol: Rol;
  cuerpo: string;
  creadoEn: string;
}

export interface TicketDetalle {
  ticket: Ticket;
  archivos: Archivo[];
  bitacora: BitacoraEntrada[];
  comentarios: Comentario[];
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

export interface Eliminacion {
  id: number;
  ticketId: number;
  folio: string;
  tipoNombre: string;
  area: 'normal' | 'curp';
  eliminadoPorNombre: string;
  motivo: string;
  creadoEn: string;
}

export interface Oficialia {
  id: number;
  nombre: string;
  numero: string;
  telefono: string;
  correo: string;
  nombreOficial: string;
  activo: boolean;
  creadoEn: string;
}