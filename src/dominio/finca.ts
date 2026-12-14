/** Panel del productor (fase 5): pedidos que recibe su finca y su catálogo. */
import type { EstadoPedido, Pedido } from './pedidos.ts';
import type { Categoria, Producto, TipoCultivo } from './tipos.ts';

export const UNIDADES = ['kg', 'libra', 'manojo', 'unidad', 'docena'] as const;
export type Unidad = (typeof UNIDADES)[number];

/** Límites que también aplica public.guardar_producto. */
export const LIMITES_PRODUCTO = {
  nombre: { min: 2, max: 60 },
  descripcion: 500,
  precio: { min: 100, max: 1_000_000 },
  disponible: 100_000,
  motivo: { min: 3, max: 300 },
  conductor: 80,
} as const;

export interface ProductoPropio extends Producto {
  publicado: boolean;
}

export interface DatosProducto {
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  tipoCultivo: TipoCultivo;
  precio: number;
  unidad: Unidad;
  disponible: number;
  publicado: boolean;
}

export interface ServicioFinca {
  /** Pedidos de la finca de quien ingresó, del más reciente al más antiguo. */
  pedidosRecibidos(): Promise<Pedido[]>;
  /** Pasa el pedido al siguiente paso. `conductor` se guarda al salir hacia el comprador. */
  avanzarPedido(id: string, conductor?: string): Promise<EstadoPedido>;
  rechazarPedido(id: string, motivo: string): Promise<void>;
  /** Todos los productos de la finca, también los pausados. */
  misProductos(): Promise<ProductoPropio[]>;
  /** Crea (sin id) o edita un producto. Devuelve su id. */
  guardarProducto(datos: DatosProducto, id?: string): Promise<string>;
}

const SIGUIENTE: Partial<Record<EstadoPedido, EstadoPedido>> = {
  recibido: 'preparando',
  preparando: 'en_camino',
  en_camino: 'entregado',
};

/** El paso que sigue, o null si el pedido ya terminó. */
export const siguienteEstado = (estado: EstadoPedido) => SIGUIENTE[estado] ?? null;

/** Solo mientras el pedido sigue en la finca. */
export const puedeRechazar = (estado: EstadoPedido) => estado === 'recibido' || estado === 'preparando';

/** Texto del botón que lleva cada pedido al siguiente paso. */
export const ACCION_AVANZAR: Partial<Record<EstadoPedido, string>> = {
  recibido: 'Empezar a preparar',
  preparando: 'Enviar al comprador',
  en_camino: 'Marcar como entregado',
};

/** Revisa los datos como lo hace la base de datos. Devuelve el primer problema, o null si están bien. */
export function revisarProducto(d: DatosProducto): string | null {
  const { nombre, descripcion, precio, disponible } = LIMITES_PRODUCTO;
  const largo = d.nombre.trim().length;
  if (largo < nombre.min || largo > nombre.max)
    return `El nombre del producto debe tener entre ${nombre.min} y ${nombre.max} caracteres.`;
  if (d.descripcion.trim().length > descripcion) return `La descripción debe tener máximo ${descripcion} caracteres.`;
  if (!UNIDADES.includes(d.unidad)) return 'Elige una unidad de venta de la lista.';
  if (!Number.isInteger(d.precio) || d.precio < precio.min || d.precio > precio.max)
    return 'El precio debe estar entre $100 y $1.000.000.';
  if (!Number.isInteger(d.disponible) || d.disponible < 0 || d.disponible > disponible)
    return 'La cantidad disponible debe ser un número entero entre 0 y 100.000.';
  return null;
}

export function revisarMotivo(motivo: string): string | null {
  const { min, max } = LIMITES_PRODUCTO.motivo;
  const largo = motivo.trim().length;
  return largo < min || largo > max ? `Escribe el motivo del rechazo: entre ${min} y ${max} caracteres.` : null;
}

/** Cuentas del resumen del panel. */
export function resumenFinca(pedidos: Pedido[], productos: ProductoPropio[]) {
  const porAtender = pedidos.filter((p) => p.estado === 'recibido').length;
  const enCurso = pedidos.filter((p) => p.estado === 'preparando' || p.estado === 'en_camino').length;
  const vendido = pedidos.filter((p) => p.estado === 'entregado').reduce((s, p) => s + p.subtotal, 0);
  const agotados = productos.filter((p) => p.publicado && p.disponible < 1).length;
  return { porAtender, enCurso, vendido, publicados: productos.filter((p) => p.publicado).length, agotados };
}
