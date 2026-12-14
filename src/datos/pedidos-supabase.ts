import type { SupabaseClient } from '@supabase/supabase-js';
import { ErrorCuenta } from '../dominio/cuentas.ts';
import type { EstadoPedido, Pedido, ServicioPedidos } from '../dominio/pedidos.ts';

export interface FilaPedido {
  id: string;
  numero: number;
  estado: EstadoPedido;
  motivo_rechazo: string | null;
  conductor: string | null;
  finca_id: string;
  finca_nombre: string;
  /** null si la finca ya no se puede leer (dejó de estar validada). */
  finca: { slug: string } | null;
  direccion: string;
  indicaciones: string;
  municipio: { id: string; nombre: string };
  fecha_entrega: string;
  hora_inicio: string;
  hora_fin: string;
  costo_envio: number;
  subtotal: number;
  creado_en: string;
  lineas: { producto_id: string; nombre: string; unidad: string; precio: number; cantidad: number }[];
}

export const COLUMNAS = `id, numero, estado, motivo_rechazo, conductor, finca_id, finca_nombre, finca:fincas(slug),
  direccion, indicaciones, municipio:municipios!inner(id, nombre), fecha_entrega, hora_inicio, hora_fin,
  costo_envio, subtotal, creado_en, lineas:pedido_lineas(producto_id, nombre, unidad, precio, cantidad)`;

/** Los mensajes de las funciones de pedidos (P0001) están escritos para la persona; el resto, no. */
export function traducir(error: { code?: string; message?: string } | null): never {
  if (error?.code === 'P0001' && error.message) throw new ErrorCuenta(error.message, { cause: error });
  throw new ErrorCuenta('No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.', { cause: error });
}

export const aPedido = (f: FilaPedido): Pedido => ({
  id: f.id,
  numero: f.numero,
  finca: { id: f.finca_id, slug: f.finca?.slug ?? null, nombre: f.finca_nombre },
  estado: f.estado,
  motivoRechazo: f.motivo_rechazo,
  conductor: f.conductor,
  entrega: {
    direccion: f.direccion,
    indicaciones: f.indicaciones,
    municipio: f.municipio,
    fecha: f.fecha_entrega,
    inicio: f.hora_inicio.slice(0, 5),
    fin: f.hora_fin.slice(0, 5),
  },
  costoEnvio: f.costo_envio,
  subtotal: f.subtotal,
  lineas: f.lineas
    .map((l) => ({ productoId: l.producto_id, nombre: l.nombre, unidad: l.unidad, precio: l.precio, cantidad: l.cantidad }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  creadoEn: f.creado_en,
});

export function crearPedidosSupabase(bd: SupabaseClient): ServicioPedidos {
  return {
    async misPedidos() {
      const { data, error } = await bd
        .from('pedidos')
        .select(COLUMNAS)
        .order('creado_en', { ascending: false })
        .order('numero', { ascending: false })
        .overrideTypes<FilaPedido[], { merge: false }>();
      if (error) traducir(error);
      return data.map(aPedido);
    },
    async crear({ direccionId, fecha, horaInicio, lineas }) {
      const { data, error } = await bd.rpc('crear_pedidos', {
        p_direccion: direccionId,
        p_fecha: fecha,
        p_hora_inicio: horaInicio,
        p_lineas: lineas.map((l) => ({ producto_id: l.productoId, cantidad: l.cantidad })),
      });
      if (error) traducir(error);
      const filas: { creado_id: string; creado_numero: number }[] = Array.isArray(data) ? data : [];
      return filas.map((f) => ({ id: f.creado_id, numero: f.creado_numero }));
    },
    async cancelar(id) {
      const { error } = await bd.rpc('cancelar_pedido', { p_pedido: id });
      if (error) traducir(error);
    },
  };
}
