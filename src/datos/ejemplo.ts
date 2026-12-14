/**
 * Datos de ejemplo: los usa la app cuando no hay Supabase configurado y de aquí sale supabase/seed.sql
 * (npm run seed:generar). Nombres, precios, costos y horarios son inventados.
 */
import type { Categoria, Finca, Producto, TipoCultivo, Zona } from '../dominio/tipos.ts';

const manana = { inicio: '08:00', fin: '10:00' };
const tarde = { inicio: '14:00', fin: '16:00' };

export const ZONAS: Zona[] = [
  { id: 'andalucia', nombre: 'Andalucía', entrega: { costoEnvio: 5000, ventanas: [manana, tarde] } },
  { id: 'bugalagrande', nombre: 'Bugalagrande', entrega: { costoEnvio: 6000, ventanas: [tarde] } },
  { id: 'cali', nombre: 'Cali', entrega: null },
  { id: 'buga', nombre: 'Guadalajara de Buga', entrega: { costoEnvio: 6000, ventanas: [manana, tarde] } },
  { id: 'palmira', nombre: 'Palmira', entrega: null },
  { id: 'riofrio', nombre: 'Riofrío', entrega: { costoEnvio: 6500, ventanas: [manana] } },
  { id: 'roldanillo', nombre: 'Roldanillo', entrega: null },
  { id: 'san-pedro', nombre: 'San Pedro', entrega: { costoEnvio: 5000, ventanas: [manana, tarde] } },
  { id: 'sevilla', nombre: 'Sevilla', entrega: null },
  { id: 'trujillo', nombre: 'Trujillo', entrega: { costoEnvio: 7500, ventanas: [manana] } },
  { id: 'tulua', nombre: 'Tuluá', entrega: { costoEnvio: 4000, ventanas: [manana, tarde] } },
  { id: 'zarzal', nombre: 'Zarzal', entrega: null },
];

const municipio = (id: string) => {
  const zona = ZONAS.find((z) => z.id === id);
  if (!zona) throw new Error(`Municipio de ejemplo desconocido: ${id}`);
  return { id: zona.id, nombre: zona.nombre };
};

const uuid = (grupo: number, n: number) => `0000000${grupo}-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const FINCAS: (Finca & { estado: 'validada' | 'pendiente' | 'rechazada' })[] = [
  {
    id: uuid(1, 1),
    slug: 'finca-la-esperanza',
    nombre: 'Finca La Esperanza',
    municipio: municipio('tulua'),
    estado: 'validada',
    historia:
      'Tres generaciones de una misma familia cultivan verduras en la zona rural de Tuluá. Hoy venden su cosecha directamente a hogares y restaurantes cercanos.',
    metodoCultivo: 'Cultivo orgánico con abono de compost propio y control natural de plagas.',
  },
  {
    id: uuid(1, 2),
    slug: 'finca-el-mirador',
    nombre: 'Finca El Mirador',
    municipio: municipio('andalucia'),
    estado: 'validada',
    historia:
      'Una finca de ladera que empezó con cebolla larga y fue sumando hierbas y hortalizas para abastecer las tiendas de barrio.',
    metodoCultivo: 'Cultivo tradicional con rotación de lotes y riego por goteo.',
  },
  {
    id: uuid(1, 3),
    slug: 'asociacion-los-alpes',
    nombre: 'Asociación Los Alpes',
    municipio: municipio('trujillo'),
    estado: 'validada',
    historia: 'Doce familias campesinas que se unieron para reunir su fruta, acordar precios justos y entregar juntas.',
    metodoCultivo: 'Cultivo agroecológico con sombra de árboles nativos y barreras vivas.',
  },
  {
    id: uuid(1, 4),
    slug: 'finca-villa-luz',
    nombre: 'Finca Villa Luz',
    municipio: municipio('buga'),
    estado: 'validada',
    historia:
      'Dedicada a raíces y tubérculos de temporada, cosecha cada semana según los pedidos para evitar desperdicio.',
    metodoCultivo: 'Cultivo tradicional con siembra escalonada.',
  },
  {
    id: uuid(1, 5),
    slug: 'finca-san-isidro',
    nombre: 'Finca San Isidro',
    municipio: municipio('san-pedro'),
    estado: 'pendiente',
    historia: 'Solicitud en revisión.',
    metodoCultivo: 'Por verificar.',
  },
];

type Fila = [
  slug: string,
  finca: number,
  nombre: string,
  categoria: Categoria,
  cultivo: TipoCultivo,
  precio: number,
  unidad: string,
  disponible: number,
  descripcion: string,
  certificaciones?: string[],
];

const ORGANICO = ['Registro orgánico (dato de ejemplo)'];

const FILAS: Fila[] = [
  ['tomate-chonto', 1, 'Tomate chonto', 'verduras', 'organico', 3200, 'kg', 120, 'Firme y de color parejo, ideal para guisos, salsas y ensaladas. Se cosecha el día antes de la entrega.', ORGANICO],
  ['cebolla-larga', 2, 'Cebolla larga', 'verduras', 'tradicional', 2500, 'kg', 80, 'Tallos tiernos y hojas verdes, recién cortada y lavada.'],
  ['aguacate-hass', 3, 'Aguacate hass', 'frutas', 'agroecologico', 7800, 'kg', 60, 'Cremoso y de tamaño mediano. Llega firme para madurar en casa en tres o cuatro días.'],
  ['yuca', 4, 'Yuca', 'tuberculos', 'tradicional', 2200, 'kg', 150, 'Blanca y harinosa, de cocción rápida. Para sancocho o frita.'],
  ['pimenton-rojo', 1, 'Pimentón rojo', 'verduras', 'organico', 5400, 'kg', 35, 'Dulce y carnoso, bueno para asar o comer crudo.', ORGANICO],
  ['lulo', 3, 'Lulo', 'frutas', 'agroecologico', 5200, 'kg', 45, 'Ácido y aromático, perfecto para jugos y lulada.'],
  ['cilantro', 2, 'Cilantro', 'verduras', 'tradicional', 1500, 'manojo', 70, 'Manojo fresco de hoja pequeña, cortado en la mañana.'],
  ['mora', 3, 'Mora', 'frutas', 'agroecologico', 6500, 'kg', 28, 'Madura y jugosa, para jugos, postres y mermelada.'],
  ['arracacha', 4, 'Arracacha', 'tuberculos', 'tradicional', 4300, 'kg', 40, 'Amarilla y suave, para sopas, purés y tortas.'],
  ['habichuela', 1, 'Habichuela', 'verduras', 'organico', 4100, 'kg', 0, 'Tierna y sin hebra. La próxima cosecha está en camino.', ORGANICO],
  ['maracuya', 3, 'Maracuyá', 'frutas', 'agroecologico', 4600, 'kg', 55, 'Pulpa abundante y muy aromática.'],
  ['papa-criolla', 4, 'Papa criolla', 'tuberculos', 'tradicional', 3900, 'kg', 90, 'Pequeña y amarilla, para ajiaco o para dorar entera.'],
  ['zanahoria', 2, 'Zanahoria', 'verduras', 'tradicional', 2100, 'kg', 100, 'Dulce y crocante, sin hojas y lista para cocinar.'],
  ['limon-tahiti', 4, 'Limón Tahití', 'frutas', 'tradicional', 3300, 'kg', 75, 'Jugoso y sin semilla.'],
  ['espinaca', 5, 'Espinaca', 'verduras', 'organico', 3000, 'manojo', 20, 'Hoja ancha y tierna.'],
];

const FOTOS: Partial<Record<string, string>> = {
  'tomate-chonto': '/productos/tomate-chonto.png',
  'cebolla-larga': '/productos/cebolla-larga.png',
  'aguacate-hass': '/productos/aguacate-hass.png',
  'yuca': '/productos/yuca.png',
  'pimenton-rojo': '/productos/pimenton-rojo.png',
  'lulo': '/productos/lulo.png',
  'cilantro': '/productos/cilantro.png',
  'mora': '/productos/mora.png',
  'maracuya': '/productos/maracuya.png',
  'arracacha': '/productos/arracacha.png',
  'zanahoria': '/productos/zanahoria.png',
  'limon-tahiti': '/productos/limon-tahiti.png',
  'papa-criolla': '/productos/papa-criolla.png',
  'habichuela': '/productos/habichuela.png',
};

/** Productos que su productor pausó: siguen existiendo pero el público no los ve. */
export const PAUSADOS = new Set<string>();

/** Todo, incluidos los productos de fincas sin validar (que el público no debe ver). */
export const PRODUCTOS: Producto[] = FILAS.map(
  ([slug, finca, nombre, categoria, tipoCultivo, precio, unidad, disponible, descripcion, certificaciones = []], i) => {
    const f = FINCAS[finca - 1];
    if (!f) throw new Error(`Finca de ejemplo desconocida: ${finca}`);
    return {
      id: uuid(2, i + 1),
      slug,
      nombre,
      descripcion,
      categoria,
      tipoCultivo,
      precio,
      unidad,
      disponible,
      certificaciones,
      imagenUrl: FOTOS[slug] ?? null,
      finca: { id: f.id, slug: f.slug, nombre: f.nombre, municipio: f.municipio },
    };
  },
);
