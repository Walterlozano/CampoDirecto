const pesos = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const cantidades = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

export const formatoPrecio = (valor: number) => `$${pesos.format(valor)}`;

const PLURALES: Record<string, string> = {
  manojo: 'manojos',
  unidad: 'unidades',
  canastilla: 'canastillas',
  libra: 'libras',
  docena: 'docenas',
};

export function formatoCantidad(valor: number, unidad: string) {
  const nombre = valor === 1 ? unidad : (PLURALES[unidad] ?? unidad);
  return `${cantidades.format(valor)} ${nombre}`;
}

/** Convierte "14:00" en "2:00 p. m.". */
export function formatoHora(hora: string) {
  const [h = 0, m = 0] = hora.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a' : 'p'}. m.`;
}

/** Minúsculas, sin tildes ni espacios sobrantes, para comparar lo que escribe la persona. */
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
