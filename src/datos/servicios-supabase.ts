import { createClient } from '@supabase/supabase-js';
import { fetchVigilado } from '../observabilidad/api.ts';
import { crearAdministracionSupabase } from './administracion-supabase.ts';
import { crearCuentasSupabase } from './cuentas-supabase.ts';
import { crearFincaSupabase } from './finca-supabase.ts';
import { crearPedidosSupabase } from './pedidos-supabase.ts';
import { crearRepositorioSupabase } from './repositorio-supabase.ts';
import type { Servicios } from './repositorio.ts';

export function crearServicios(url: string, clave: string): Servicios {
  // Todas las llamadas pasan por fetchVigilado: tiempo límite y registro de fallos de la API.
  // Una sola capa de reintentos: la de TanStack Query (main.tsx). Con los reintentos propios de supabase-js
  // (hasta 3, con esperas de 1, 2 y 4 s) sumados, una API caída dejaba la pantalla cargando mucho más tiempo.
  const bd = createClient(url, clave, { global: { fetch: fetchVigilado() }, db: { retry: false } });
  return {
    repositorio: crearRepositorioSupabase(bd),
    cuentas: crearCuentasSupabase(bd),
    pedidos: crearPedidosSupabase(bd),
    finca: crearFincaSupabase(bd),
    administracion: crearAdministracionSupabase(bd),
  };
}
