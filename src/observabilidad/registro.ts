/**
 * Registro de eventos de la app: una línea JSON por evento en la consola del navegador, más los últimos eventos
 * en memoria para la página /estado. Nunca guarda datos personales ni credenciales: se ocultan antes de escribir.
 */

export type Nivel = 'info' | 'aviso' | 'error';

export interface Evento {
  momento: string;
  nivel: Nivel;
  evento: string;
  version: string;
  [dato: string]: unknown;
}

/** Versión del código que corre: el commit en CI (VITE_VERSION), "local" en desarrollo. */
export const VERSION = (import.meta.env.VITE_VERSION as string | undefined) || 'local';

/** Claves cuyos valores nunca se escriben, en cualquier nivel del objeto. */
const CLAVE_SENSIBLE = /correo|email|contrasena|password|token|clave|apikey|authorization|secret|telefono|direccion|indicaciones|nombre/i;
const CORREO = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const CLAVE_SUPABASE = /sb_(?:publishable|secret)_[\w-]+/g;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LARGO_MAXIMO = 300;

/** Quita de un texto lo que identifica a alguien o da acceso: correos, tokens, claves e identificadores. */
export function limpiarTexto(texto: string) {
  const limpio = texto
    .replace(JWT, '[token]')
    .replace(CLAVE_SUPABASE, '[clave]')
    .replace(CORREO, '[correo]')
    .replace(UUID, '[id]');
  return limpio.length > LARGO_MAXIMO ? `${limpio.slice(0, LARGO_MAXIMO)}…` : limpio;
}

/** Copia los datos ocultando las claves sensibles y limpiando los textos. */
export function limpiar(valor: unknown, profundidad = 0): unknown {
  if (typeof valor === 'string') return limpiarTexto(valor);
  if (valor === null || typeof valor !== 'object') return valor;
  if (profundidad > 4) return '[…]';
  if (Array.isArray(valor)) return valor.slice(0, 20).map((v) => limpiar(v, profundidad + 1));
  return Object.fromEntries(
    Object.entries(valor).map(([clave, v]) => [clave, CLAVE_SENSIBLE.test(clave) ? '[oculto]' : limpiar(v, profundidad + 1)]),
  );
}

const MAX_PROFUNDIDAD_CAUSA = 4;

/** Lo útil de un error para investigarlo, sin la pila completa ni datos de la persona. */
function describirErrorRecursivo(error: unknown, profundidad: number): Record<string, unknown> {
  if (profundidad > MAX_PROFUNDIDAD_CAUSA) return { tipo: 'Error', mensaje: '[causa truncada]' };
  if (!(error instanceof Error) && (typeof error !== 'object' || error === null))
    return { tipo: typeof error, mensaje: limpiarTexto(String(error)) };
  const e = error as { name?: unknown; message?: unknown; code?: unknown; status?: unknown; cause?: unknown };
  const datos: Record<string, unknown> = {
    tipo: typeof e.name === 'string' ? e.name : 'Error',
    mensaje: limpiarTexto(String(e.message ?? '')),
  };
  if ((typeof e.code === 'string' && e.code) || typeof e.code === 'number') datos.codigo = e.code;
  if (typeof e.status === 'number') datos.estadoHttp = e.status;
  if (e.cause !== undefined && e.cause !== null) datos.causa = describirErrorRecursivo(e.cause, profundidad + 1);
  return datos;
}

export function describirError(error: unknown): Record<string, unknown> {
  return describirErrorRecursivo(error, 0);
}

const MAXIMO_RECIENTES = 50;
const guardados: Evento[] = [];

/** Escribe un evento. `datos` pasa por `limpiar`, así que se puede pasar un error o un objeto sin miedo. */
export function registrar(nivel: Nivel, evento: string, datos: Record<string, unknown> = {}): Evento {
  const linea: Evento = {
    momento: new Date().toISOString(),
    nivel,
    evento,
    version: VERSION,
    ...(limpiar(datos) as Record<string, unknown>),
  };
  guardados.push(linea);
  if (guardados.length > MAXIMO_RECIENTES) guardados.shift();
  const salida = nivel === 'error' ? console.error : nivel === 'aviso' ? console.warn : console.info;
  salida(JSON.stringify(linea));
  return linea;
}

/** Los últimos eventos, del más reciente al más antiguo. */
export const recientes = (): Evento[] => [...guardados].reverse();

/** Solo para pruebas. */
export const vaciarRegistro = () => void guardados.splice(0);

/** Código corto para que la persona lo mencione al pedir ayuda y el equipo lo busque en el registro. */
export const nuevoCodigo = () => Math.random().toString(36).slice(2, 8).toUpperCase();

/** Describe una consulta de TanStack Query sin los identificadores de usuario que lleva la clave. */
export const nombreConsulta = (clave: readonly unknown[]) =>
  clave
    .filter((parte) => typeof parte === 'string' && !ES_UUID.test(parte))
    .join('/') || 'consulta';
