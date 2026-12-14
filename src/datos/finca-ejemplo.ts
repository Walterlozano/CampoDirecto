/**
 * Panel del productor de demostración. Aplica las mismas reglas que public.avanzar_pedido,
 * public.rechazar_pedido y public.guardar_producto, sobre los datos en memoria de la pestaña.
 */
import { ErrorCuenta } from '../dominio/cuentas.ts';
import { puedeRechazar, revisarMotivo, revisarProducto, siguienteEstado, type ServicioFinca } from '../dominio/finca.ts';
import type { Pedido } from '../dominio/pedidos.ts';
import type { SesionDemo } from './cuentas-ejemplo.ts';
import { FINCAS, PAUSADOS, PRODUCTOS } from './ejemplo.ts';

const slug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Global y no por instancia: el catálogo de ejemplo (PRODUCTOS) es compartido y sus ids no se pueden repetir.
let serie = 0;

export function crearFincaEjemplo(sesion: () => SesionDemo | null, pedidos: () => Pedido[]): ServicioFinca {
  const miFinca = () => {
    const actual = sesion();
    if (!actual) throw new ErrorCuenta('Ingresa para continuar.');
    const finca = FINCAS.find((f) => f.id === actual.fincaId && f.estado === 'validada');
    if (!finca) throw new ErrorCuenta('Tu finca debe estar validada para vender.');
    return finca;
  };
  const pedidoPropio = (id: string) => {
    const finca = miFinca();
    const pedido = pedidos().find((p) => p.id === id && p.finca.id === finca.id);
    if (!pedido) throw new ErrorCuenta('No encontramos ese pedido.');
    return pedido;
  };

  return {
    async pedidosRecibidos() {
      const finca = miFinca();
      return structuredClone(
        pedidos()
          .filter((p) => p.finca.id === finca.id)
          .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.numero - a.numero),
      );
    },

    async avanzarPedido(id, conductor) {
      const pedido = pedidoPropio(id);
      const siguiente = siguienteEstado(pedido.estado);
      if (!siguiente) throw new ErrorCuenta('Este pedido ya terminó: no tiene más pasos.');
      const quien = conductor?.trim() ?? '';
      if (quien.length > 80) throw new ErrorCuenta('El nombre de quien entrega debe tener máximo 80 caracteres.');
      pedido.estado = siguiente;
      if (siguiente === 'en_camino') pedido.conductor = quien || null;
      return siguiente;
    },

    async rechazarPedido(id, motivo) {
      const pedido = pedidoPropio(id);
      const problema = revisarMotivo(motivo);
      if (problema) throw new ErrorCuenta(problema);
      if (!puedeRechazar(pedido.estado))
        throw new ErrorCuenta('Este pedido ya no se puede rechazar: ya salió de la finca o terminó.');
      pedido.estado = 'rechazado';
      pedido.motivoRechazo = motivo.trim();
      for (const l of pedido.lineas) {
        const producto = PRODUCTOS.find((p) => p.id === l.productoId);
        if (producto) producto.disponible += l.cantidad;
      }
    },

    async misProductos() {
      const finca = miFinca();
      return PRODUCTOS.filter((p) => p.finca.id === finca.id)
        .map((p) => ({ ...structuredClone(p), publicado: !PAUSADOS.has(p.id) }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    },

    async guardarProducto(datos, id) {
      const finca = miFinca();
      const problema = revisarProducto(datos);
      if (problema) throw new ErrorCuenta(problema);
      const { publicado, ...campos } = datos;
      const limpio = { ...campos, nombre: campos.nombre.trim(), descripcion: campos.descripcion.trim() };

      let producto = id ? PRODUCTOS.find((p) => p.id === id && p.finca.id === finca.id) : undefined;
      if (id && !producto) throw new ErrorCuenta('No encontramos ese producto.');
      if (producto) Object.assign(producto, limpio);
      else {
        const nuevoId = `producto-demo-${++serie}`;
        producto = {
          ...limpio,
          id: nuevoId,
          slug: [slug(limpio.nombre), nuevoId].filter(Boolean).join('-'),
          certificaciones: [],
          imagenUrl: null,
          finca: { id: finca.id, slug: finca.slug, nombre: finca.nombre, municipio: finca.municipio },
        };
        PRODUCTOS.push(producto);
      }
      if (publicado) PAUSADOS.delete(producto.id);
      else PAUSADOS.add(producto.id);
      return producto.id;
    },
  };
}
