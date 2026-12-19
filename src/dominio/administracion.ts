import type { MiFinca } from './cuentas.ts';
import { ESTADOS_PEDIDO, type EstadoPedido } from './pedidos.ts';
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

/** Cifras agregadas de la plataforma: las mismas que calcula public.metricas_plataforma. */
export interface Metricas {
  compradores: number;
  productores: number;
  pedidos: number;
  /** Pedidos creados en los últimos 7 días. */
  ultimos7: number;
  porEstado: Record<EstadoPedido, number>;
  /** Valor de los productos entregados, sin el envío. */
  ventasEntregadas: number;
  compradoresConPedido: number;
  compradoresQueRepiten: number;
  publicados: number;
  agotados: number;
}

export interface ServicioAdministracion {
  fincas(): Promise<FincaPorRevisar[]>;
  metricas(): Promise<Metricas>;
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

export const sinPedidos = (): Record<EstadoPedido, number> =>
  Object.fromEntries(ESTADOS_PEDIDO.map((e) => [e, 0])) as Record<EstadoPedido, number>;

/** Para los datos de ejemplo: mismas reglas que public.metricas_plataforma. */
export function calcularMetricas(datos: {
  roles: { compradores: number; productores: number };
  pedidos: { compradorId: string; estado: EstadoPedido; subtotal: number; creadoEn: string }[];
  productos: { disponible: number }[];
  hoy: Date;
}): Metricas {
  const porEstado = sinPedidos();
  const porComprador = new Map<string, number>();
  const desde = datos.hoy.getTime() - 7 * 24 * 60 * 60 * 1000;
  let ventasEntregadas = 0;
  let ultimos7 = 0;
  for (const p of datos.pedidos) {
    porEstado[p.estado]++;
    porComprador.set(p.compradorId, (porComprador.get(p.compradorId) ?? 0) + 1);
    if (p.estado === 'entregado') ventasEntregadas += p.subtotal;
    if (new Date(p.creadoEn).getTime() >= desde) ultimos7++;
  }
  return {
    ...datos.roles,
    pedidos: datos.pedidos.length,
    ultimos7,
    porEstado,
    ventasEntregadas,
    compradoresConPedido: porComprador.size,
    compradoresQueRepiten: [...porComprador.values()].filter((n) => n >= 2).length,
    publicados: datos.productos.length,
    agotados: datos.productos.filter((p) => p.disponible < 1).length,
  };
}

/** Indicadores de éxito: null cuando todavía no hay datos para calcularlos. */
export function indicadores(m: Metricas) {
  const entregados = m.porEstado.entregado;
  const terminados = entregados + m.porEstado.rechazado + m.porEstado.cancelado;
  const proporcion = (parte: number, todo: number) => (todo > 0 ? parte / todo : null);
  return {
    /** Pedidos entregados entre los que ya terminaron. */
    tasaEntrega: proporcion(entregados, terminados),
    /** Compradores con dos o más pedidos entre los que han comprado (retención). */
    recompra: proporcion(m.compradoresQueRepiten, m.compradoresConPedido),
    /** Valor promedio de un pedido entregado, sin envío. */
    ticketPromedio: entregados > 0 ? Math.round(m.ventasEntregadas / entregados) : null,
  };
}
