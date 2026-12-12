import { normalizar } from './formato.ts';
import type { Zona } from './tipos.ts';

export type ResultadoCobertura =
  | { tipo: 'cubierto'; zona: Zona; entrega: NonNullable<Zona['entrega']> }
  | { tipo: 'sin-cobertura'; zona: Zona }
  | { tipo: 'desconocido' };

export function verificarCobertura(zonas: Zona[], texto: string): ResultadoCobertura {
  const buscado = normalizar(texto);
  // A Guadalajara de Buga casi todo el mundo le dice "Buga": también se acepta el identificador.
  const zona = zonas.find((z) => normalizar(z.nombre) === buscado || z.id.replaceAll('-', ' ') === buscado);
  if (!zona) return { tipo: 'desconocido' };
  return zona.entrega ? { tipo: 'cubierto', zona, entrega: zona.entrega } : { tipo: 'sin-cobertura', zona };
}
