import type { SupabaseClient } from '@supabase/supabase-js';
import type { Categoria, TipoCultivo } from '../dominio/tipos.ts';
import type { Repositorio } from './repositorio.ts';

interface FilaMunicipio {
  id: string;
  nombre: string;
}
interface FilaFinca {
  id: string;
  slug: string;
  nombre: string;
  historia: string;
  metodo_cultivo: string;
  municipio: FilaMunicipio;
}
export interface FilaProducto {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  tipo_cultivo: TipoCultivo;
  precio: number;
  unidad: string;
  disponible: number;
  certificaciones: string[];
  imagen_url: string | null;
  estado?: 'publicado' | 'pausado';
  finca: { id: string; slug: string; nombre: string; estado?: string; municipio: FilaMunicipio };
}
export const COLUMNAS_PRODUCTO = `id, slug, nombre, descripcion, categoria, tipo_cultivo, precio, unidad, disponible,
  certificaciones, imagen_url, finca:fincas!inner(id, slug, nombre, estado, municipio:municipios!inner(id, nombre))`;

export const aProducto = ({
  tipo_cultivo,
  imagen_url,
  estado: _publicacion,
  finca: { estado: _validacion, ...finca },
  ...p
}: FilaProducto) => ({
  ...p,
  finca,
  tipoCultivo: tipo_cultivo,
  imagenUrl: imagen_url,
  disponible: Number(p.disponible),
});

interface FilaZona extends FilaMunicipio {
  zona: { costo_envio: number; ventanas: { hora_inicio: string; hora_fin: string }[] } | null;
}

export function crearRepositorioSupabase(bd: SupabaseClient): Repositorio {
  return {
    async productos() {
      const { data, error } = await bd
        .from('productos')
        .select(COLUMNAS_PRODUCTO)
        // Un productor también lee los suyos pausados o de su finca sin validar: el catálogo público no.
        .eq('estado', 'publicado')
        .eq('finca.estado', 'validada')
        .order('actualizado_en', { ascending: false })
        .order('id')
        .overrideTypes<FilaProducto[], { merge: false }>();
      if (error) throw error;
      return data.map(aProducto);
    },
    async fincas() {
      const { data, error } = await bd
        .from('fincas')
        .select('id, slug, nombre, historia, metodo_cultivo, municipio:municipios!inner(id, nombre)')
        .eq('estado', 'validada') // un productor también puede leer la suya sin validar
        .order('nombre')
        .overrideTypes<FilaFinca[], { merge: false }>();
      if (error) throw error;
      return data.map(({ metodo_cultivo, ...f }) => ({ ...f, metodoCultivo: metodo_cultivo }));
    },
    async zonas() {
      const { data, error } = await bd
        .from('municipios')
        .select('id, nombre, zona:zonas_entrega(costo_envio, ventanas:ventanas_entrega(hora_inicio, hora_fin))')
        .order('nombre')
        .overrideTypes<FilaZona[], { merge: false }>();
      if (error) throw error;
      return data.map(({ id, nombre, zona }) => ({
        id,
        nombre,
        entrega: zona && {
          costoEnvio: zona.costo_envio,
          ventanas: zona.ventanas
            .map((v) => ({ inicio: v.hora_inicio.slice(0, 5), fin: v.hora_fin.slice(0, 5) }))
            .sort((a, b) => a.inicio.localeCompare(b.inicio)),
        },
      }));
    },
  };
}
