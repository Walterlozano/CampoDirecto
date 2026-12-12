import { createClient } from '@supabase/supabase-js';
import { crearCuentasSupabase } from './cuentas-supabase.ts';
import { crearPedidosSupabase } from './pedidos-supabase.ts';
import { crearRepositorioSupabase } from './repositorio-supabase.ts';
import type { Servicios } from './repositorio.ts';

export function crearServicios(url: string, clave: string): Servicios {
  const bd = createClient(url, clave);
  return { repositorio: crearRepositorioSupabase(bd), cuentas: crearCuentasSupabase(bd), pedidos: crearPedidosSupabase(bd) };
}
