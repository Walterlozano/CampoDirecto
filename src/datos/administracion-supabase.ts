import type { SupabaseClient } from '@supabase/supabase-js';
import type { EstadoFinca, ServicioAdministracion } from '../dominio/administracion.ts';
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
    async revisarFinca(id, estado) {
      const { error } = await bd.rpc('revisar_finca', { p_finca: id, p_estado: estado });
      if (error) traducir(error);
    },
  };
}
