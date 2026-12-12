import { FINCAS, PRODUCTOS, ZONAS } from './ejemplo.ts';
import type { Repositorio } from './repositorio.ts';

// Mismas reglas que las políticas RLS: solo fincas validadas.
const validadas = FINCAS.filter((f) => f.estado === 'validada');
const ids = new Set(validadas.map((f) => f.id));

export const repositorioEjemplo: Repositorio = {
  productos: async () => PRODUCTOS.filter((p) => ids.has(p.finca.id)),
  fincas: async () => validadas,
  zonas: async () => ZONAS,
};
