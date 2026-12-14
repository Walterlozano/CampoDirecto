import type { SupabaseClient } from '@supabase/supabase-js';
import { ErrorCuenta } from '../dominio/cuentas.ts';
import type { ServicioFinca } from '../dominio/finca.ts';
import type { EstadoPedido } from '../dominio/pedidos.ts';
import { aPedido, COLUMNAS, traducir, type FilaPedido } from './pedidos-supabase.ts';
import { aProducto, COLUMNAS_PRODUCTO, type FilaProducto } from './repositorio-supabase.ts';

export function crearFincaSupabase(bd: SupabaseClient): ServicioFinca {
  /** La finca de quien ingresó. Las políticas ya limitan lo que se ve; esto además separa lo propio de lo público. */
  async function miFincaId() {
    const { data, error } = await bd.from('fincas_propietarios').select('finca_id').maybeSingle();
    if (error) traducir(error);
    if (!data) throw new ErrorCuenta('Tu cuenta aún no tiene una finca asociada.');
    return (data as { finca_id: string }).finca_id;
  }

  return {
    async pedidosRecibidos() {
      const finca = await miFincaId();
      const { data, error } = await bd
        .from('pedidos')
        .select(COLUMNAS)
        .eq('finca_id', finca)
        .order('creado_en', { ascending: false })
        .order('numero', { ascending: false })
        .overrideTypes<FilaPedido[], { merge: false }>();
      if (error) traducir(error);
      return data.map(aPedido);
    },
    async avanzarPedido(id, conductor) {
      const { data, error } = await bd.rpc('avanzar_pedido', { p_pedido: id, p_conductor: conductor ?? null });
      if (error) traducir(error);
      return data as EstadoPedido;
    },
    async rechazarPedido(id, motivo) {
      const { error } = await bd.rpc('rechazar_pedido', { p_pedido: id, p_motivo: motivo });
      if (error) traducir(error);
    },
    async misProductos() {
      const finca = await miFincaId();
      const { data, error } = await bd
        .from('productos')
        .select(`${COLUMNAS_PRODUCTO}, estado`)
        .eq('finca_id', finca)
        .order('nombre')
        .overrideTypes<FilaProducto[], { merge: false }>();
      if (error) traducir(error);
      return data.map((f) => ({ ...aProducto(f), publicado: f.estado === 'publicado' }));
    },
    async guardarProducto(d, id) {
      const { data, error } = await bd.rpc('guardar_producto', {
        p_id: id ?? null,
        p_nombre: d.nombre,
        p_descripcion: d.descripcion,
        p_categoria: d.categoria,
        p_tipo_cultivo: d.tipoCultivo,
        p_precio: d.precio,
        p_unidad: d.unidad,
        p_disponible: d.disponible,
        p_publicado: d.publicado,
      });
      if (error) traducir(error);
      return data as string;
    },
  };
}
