import { FINCAS, PAUSADOS, PRODUCTOS, ZONAS } from './ejemplo.ts';
import type { Repositorio } from './repositorio.ts';

// Mismas reglas que las políticas RLS: solo productos publicados de fincas validadas.
// Se calcula en cada consulta: el administrador de ejemplo puede validar o rechazar fincas.
const validadas = () => FINCAS.filter((f) => f.estado === 'validada');

export const repositorioEjemplo: Repositorio = {
  productos: async () => {
    const ids = new Set(validadas().map((f) => f.id));
    return PRODUCTOS.filter((p) => ids.has(p.finca.id) && !PAUSADOS.has(p.id));
  },
  fincas: async () => validadas(),
  zonas: async () => ZONAS,
};
