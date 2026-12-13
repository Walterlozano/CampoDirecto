import { describirError, registrar } from './registro.ts';

export type EstadoServicio = 'disponible' | 'lento' | 'caido';

export interface Disponibilidad {
  estado: EstadoServicio;
  ms: number;
  /** Mensaje técnico corto cuando falla; ya sin datos sensibles. */
  detalle?: string;
}

/** Una respuesta más lenta que esto cuenta como servicio degradado. */
export const UMBRAL_LENTO_MS = 2_000;

/**
 * Indicador de disponibilidad: hace una consulta pequeña y pública (las zonas de entrega) y mide cuánto tarda.
 * `sondear` se pasa desde fuera para poder probarlo sin red.
 */
export async function comprobarDisponibilidad(
  sondear: () => Promise<unknown>,
  ahora: () => number = () => performance.now(),
): Promise<Disponibilidad> {
  const inicio = ahora();
  try {
    await sondear();
    const ms = Math.round(ahora() - inicio);
    const estado = ms >= UMBRAL_LENTO_MS ? 'lento' : 'disponible';
    registrar(estado === 'lento' ? 'aviso' : 'info', 'disponibilidad', { estado, ms });
    return { estado, ms };
  } catch (error) {
    const ms = Math.round(ahora() - inicio);
    const descripcion = describirError(error);
    registrar('error', 'disponibilidad', { estado: 'caido', ms, error: descripcion });
    return { estado: 'caido', ms, detalle: String(descripcion.mensaje ?? '') };
  }
}
