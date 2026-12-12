import { createClient } from '@supabase/supabase-js';
import { fetchVigilado } from '../observabilidad/api.ts';
import { crearCuentasSupabase } from './cuentas-supabase.ts';
import { crearPedidosSupabase } from './pedidos-supabase.ts';
import { crearRepositorioSupabase } from './repositorio-supabase.ts';
import type { Servicios } from './repositorio.ts';

export function crearServicios(url: string, clave: string): Servicios {
  // Todas las llamadas pasan por fetchVigilado: tiempo límite y registro de fallos de la API.
  const bd = createClient(url, clave, { global: { fetch: fetchVigilado() } });
  return { repositorio: crearRepositorioSupabase(bd), cuentas: crearCuentasSupabase(bd), pedidos: crearPedidosSupabase(bd) };
}
