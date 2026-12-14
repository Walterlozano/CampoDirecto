import type { ServicioAdministracion } from '../dominio/administracion.ts';
import type { ServicioCuentas } from '../dominio/cuentas.ts';
import type { ServicioFinca } from '../dominio/finca.ts';
import type { ServicioPedidos } from '../dominio/pedidos.ts';
import type { Finca, Producto, Zona } from '../dominio/tipos.ts';

export interface Repositorio {
  productos(): Promise<Producto[]>;
  fincas(): Promise<Finca[]>;
  zonas(): Promise<Zona[]>;
}

export interface Servicios {
  repositorio: Repositorio;
  cuentas: ServicioCuentas;
  pedidos: ServicioPedidos;
  finca: ServicioFinca;
  administracion: ServicioAdministracion;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const usaDatosDeEjemplo = !url || !clave;

let pendiente: Promise<Servicios> | undefined;

/** Carga solo la fuente que se usa, para no bajar Supabase en el modo de ejemplo. */
export function obtenerServicios(): Promise<Servicios> {
  pendiente ??= cargar().catch((error: unknown) => {
    pendiente = undefined; // para que "Reintentar" vuelva a descargar el módulo
    throw error;
  });
  return pendiente;
}

async function cargar(): Promise<Servicios> {
  if (!url || !clave) return (await import('./servicios-ejemplo.ts')).crearServicios();
  return (await import('./servicios-supabase.ts')).crearServicios(url, clave);
}
