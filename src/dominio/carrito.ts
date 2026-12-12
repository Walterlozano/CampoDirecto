import type { Producto } from './tipos.ts';

/** Solo se guarda qué y cuánto: precio y disponibilidad se leen siempre del catálogo. */
export interface LineaCarrito {
  productoId: string;
  cantidad: number;
}

export const limitar = (cantidad: number, disponible: number) =>
  Math.max(0, Math.min(Math.floor(cantidad), Math.floor(disponible)));

export function ponerCantidad(lineas: LineaCarrito[], producto: Producto, cantidad: number): LineaCarrito[] {
  const final = limitar(cantidad, producto.disponible);
  if (final === 0) return lineas.filter((l) => l.productoId !== producto.id);
  if (!lineas.some((l) => l.productoId === producto.id))
    return [...lineas, { productoId: producto.id, cantidad: final }];
  return lineas.map((l) => (l.productoId === producto.id ? { ...l, cantidad: final } : l));
}

export function agregar(lineas: LineaCarrito[], producto: Producto, cantidad: number): LineaCarrito[] {
  const actual = lineas.find((l) => l.productoId === producto.id)?.cantidad ?? 0;
  return ponerCantidad(lineas, producto, actual + cantidad);
}

/** Valida lo que venga de localStorage: puede estar dañado o ser de otra versión. */
export function leerLineas(json: string | null): LineaCarrito[] {
  try {
    const datos: unknown = JSON.parse(json ?? '[]');
    if (!Array.isArray(datos)) return [];
    const vistos = new Set<string>();
    return datos.filter((l): l is LineaCarrito => {
      const valida =
        typeof l?.productoId === 'string' &&
        Number.isInteger(l?.cantidad) &&
        l.cantidad > 0 &&
        !vistos.has(l.productoId);
      if (valida) vistos.add(l.productoId);
      return valida;
    });
  } catch {
    return [];
  }
}

export interface LineaDetallada {
  producto: Producto;
  cantidad: number;
  /** Lo pedido supera lo que queda. */
  excede: boolean;
}

export interface GrupoFinca {
  finca: Producto['finca'];
  lineas: LineaDetallada[];
  subtotal: number;
}

/** Un pedido por finca: agrupa las líneas y aparta los productos que ya no están en el catálogo. */
export function resumirCarrito(lineas: LineaCarrito[], productos: Producto[]) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  const grupos = new Map<string, GrupoFinca>();
  const noDisponibles: string[] = [];
  for (const { productoId, cantidad } of lineas) {
    const producto = porId.get(productoId);
    if (!producto) {
      noDisponibles.push(productoId);
      continue;
    }
    const grupo = grupos.get(producto.finca.id) ?? { finca: producto.finca, lineas: [], subtotal: 0 };
    grupo.lineas.push({ producto, cantidad, excede: cantidad > Math.floor(producto.disponible) });
    grupo.subtotal += producto.precio * cantidad;
    grupos.set(producto.finca.id, grupo);
  }
  const lista = [...grupos.values()];
  return { grupos: lista, noDisponibles, total: lista.reduce((s, g) => s + g.subtotal, 0) };
}
