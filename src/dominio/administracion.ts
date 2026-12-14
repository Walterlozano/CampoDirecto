import type { MiFinca } from './cuentas.ts';
import type { Municipio } from './tipos.ts';

export type EstadoFinca = MiFinca['estado'];

/** Una finca vista por el administrador, con quién la atiende. */
export interface FincaPorRevisar {
  id: string;
  nombre: string;
  municipio: Municipio;
  estado: EstadoFinca;
  /** ISO; null en las fincas de ejemplo que vienen con la app. */
  creadoEn: string | null;
  /** Nombre del productor; null si la finca no tiene una cuenta asociada. */
  productor: string | null;
  telefono: string;
  productos: number;
}

export interface ServicioAdministracion {
  fincas(): Promise<FincaPorRevisar[]>;
  revisarFinca(id: string, estado: 'validada' | 'rechazada'): Promise<void>;
}

/** Pendientes primero; dentro de cada grupo, las más nuevas arriba. */
export function ordenarFincas(fincas: FincaPorRevisar[]) {
  return [...fincas].sort(
    (a, b) =>
      Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente') ||
      (b.creadoEn ?? '').localeCompare(a.creadoEn ?? '') ||
      a.nombre.localeCompare(b.nombre, 'es'),
  );
}

export function cuentaPorEstado(fincas: FincaPorRevisar[]) {
  const cuenta: Record<EstadoFinca, number> = { pendiente: 0, validada: 0, rechazada: 0 };
  for (const f of fincas) cuenta[f.estado]++;
  return cuenta;
}
