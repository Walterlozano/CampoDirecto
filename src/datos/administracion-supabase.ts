import type { SupabaseClient } from '@supabase/supabase-js';
import { sinPedidos, type EstadoFinca, type ServicioAdministracion } from '../dominio/administracion.ts';
import { traducir } from './pedidos-supabase.ts';

interface FilaFinca {
  id: string;
  nombre: string;
  municipio_id: string;
  municipio: string;
  estado: EstadoFinca;
  creado_en: string;
  productor: string | null;
  telefono: string | null;
  productos: number;
}

/** Todo pasa por funciones que comprueban en el servidor que quien llama es administrador. */
export function crearAdministracionSupabase(bd: SupabaseClient): ServicioAdministracion {
  return {
    async fincas() {
      const { data, error } = await bd.rpc('fincas_por_revisar');
      if (error) traducir(error);
      return ((data ?? []) as FilaFinca[]).map((f) => ({
        id: f.id,
        nombre: f.nombre,
        municipio: { id: f.municipio_id, nombre: f.municipio },
        estado: f.estado,
        creadoEn: f.creado_en,
        productor: f.productor,
        telefono: f.telefono ?? '',
        productos: Number(f.productos),
      }));
    },
    async metricas() {
      const { data, error } = await bd.rpc('metricas_plataforma');
      if (error) traducir(error);
      const m = data as Record<string, number> & { por_estado: Record<string, number> };
      return {
        compradores: Number(m.compradores),
        productores: Number(m.productores),
        pedidos: Number(m.pedidos),
        ultimos7: Number(m.ultimos7),
        porEstado: { ...sinPedidos(), ...m.por_estado },
        ventasEntregadas: Number(m.ventas_entregadas),
        compradoresConPedido: Number(m.compradores_con_pedido),
        compradoresQueRepiten: Number(m.compradores_que_repiten),
        publicados: Number(m.publicados),
        agotados: Number(m.agotados),
      };
    },
    async revisarFinca(id, estado) {
      const { error } = await bd.rpc('revisar_finca', { p_finca: id, p_estado: estado });
      if (error) traducir(error);
    },
  };
}
