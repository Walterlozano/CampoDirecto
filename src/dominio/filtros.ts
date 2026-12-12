import { normalizar } from './formato.ts';
import { CATEGORIAS, TIPOS_CULTIVO, type Categoria, type Producto, type TipoCultivo } from './tipos.ts';

export const ORDENES = {
  recientes: 'Más recientes',
  'precio-asc': 'Precio: menor a mayor',
  'precio-desc': 'Precio: mayor a menor',
  nombre: 'Nombre: A a Z',
} as const;
export type Orden = keyof typeof ORDENES;

export interface Filtros {
  q: string;
  categoria: Categoria | null;
  municipio: string | null;
  precioMax: number | null;
  cultivo: TipoCultivo | null;
}

/** Lee los filtros de la URL; un valor desconocido se ignora en vez de vaciar la lista. */
export function leerFiltros(params: URLSearchParams): Filtros {
  const precio = Number(params.get('precioMax'));
  return {
    q: params.get('q')?.trim() ?? '',
    categoria: CATEGORIAS.find((c) => c === params.get('categoria')) ?? null,
    municipio: params.get('municipio') || null,
    precioMax: Number.isFinite(precio) && precio > 0 ? precio : null,
    cultivo: TIPOS_CULTIVO.find((t) => t === params.get('cultivo')) ?? null,
  };
}

export function filtrarProductos(productos: Producto[], f: Filtros): Producto[] {
  const palabras = normalizar(f.q).split(' ').filter(Boolean);
  return productos.filter((p) => {
    const texto = normalizar(`${p.nombre} ${p.finca.nombre}`);
    return (
      palabras.every((palabra) => texto.includes(palabra)) &&
      (!f.categoria || p.categoria === f.categoria) &&
      (!f.municipio || p.finca.municipio.id === f.municipio) &&
      (f.precioMax === null || p.precio <= f.precioMax) &&
      (!f.cultivo || p.tipoCultivo === f.cultivo)
    );
  });
}

export function leerOrden(params: URLSearchParams): Orden {
  const valor = params.get('orden');
  return valor && Object.hasOwn(ORDENES, valor) ? (valor as Orden) : 'recientes';
}

/** Los agotados van siempre al final, sin importar el orden elegido. */
export function ordenarProductos(productos: Producto[], orden: Orden): Producto[] {
  const comparar = {
    recientes: () => 0,
    'precio-asc': (a: Producto, b: Producto) => a.precio - b.precio,
    'precio-desc': (a: Producto, b: Producto) => b.precio - a.precio,
    nombre: (a: Producto, b: Producto) => a.nombre.localeCompare(b.nombre, 'es'),
  }[orden];
  return productos.toSorted(
    (a, b) => Number(a.disponible < 1) - Number(b.disponible < 1) || comparar(a, b),
  );
}
