/**
 * Pedidos de demostración para cuando no hay Supabase. Viven en la memoria de la pestaña, como las cuentas,
 * y aplican las mismas reglas que public.crear_pedidos y public.cancelar_pedido.
 */
import { ErrorCuenta } from '../dominio/cuentas.ts';
import { fechasDeEntrega, puedeCancelar, type Pedido, type ServicioPedidos } from '../dominio/pedidos.ts';
import type { Producto } from '../dominio/tipos.ts';
import type { SesionDemo } from './cuentas-ejemplo.ts';
import { FINCAS, PAUSADOS, PRODUCTOS, ZONAS } from './ejemplo.ts';

const validada = (fincaId: string) => FINCAS.some((f) => f.id === fincaId && f.estado === 'validada');

export function crearPedidosEjemplo(
  sesion: () => SesionDemo | null,
  hoy: () => Date = () => new Date(),
): ServicioPedidos & { todos(): Pedido[]; conComprador(): { compradorId: string; pedido: Pedido }[] } {
  const porCuenta = new Map<string, Pedido[]>();
  let numero = 1000;
  let serie = 0;

  const exigir = () => {
    const actual = sesion();
    if (!actual) throw new ErrorCuenta('Ingresa para hacer tu pedido.');
    return actual;
  };
  const delUsuario = (id: string) => porCuenta.get(id) ?? [];

  return {
    /** Todos los pedidos guardados, de todas las cuentas: los usa el panel del productor de ejemplo. */
    todos: () => [...porCuenta.values()].flat(),
    /** Cada pedido con la cuenta que lo hizo: lo usan las métricas de la administración de ejemplo. */
    conComprador: () => [...porCuenta].flatMap(([compradorId, lista]) => lista.map((pedido) => ({ compradorId, pedido }))),
    misPedidos: async () => structuredClone(delUsuario(exigir().perfil.id)),

    async crear({ direccionId, fecha, horaInicio, lineas }) {
      const { perfil, direcciones } = exigir();
      if (perfil.rol !== 'comprador') throw new ErrorCuenta('Solo las cuentas de comprador pueden hacer pedidos.');
      const destino = direcciones.find((d) => d.id === direccionId);
      if (!destino) throw new ErrorCuenta('Elige una de tus direcciones guardadas.');
      const entrega = ZONAS.find((z) => z.id === destino.municipio.id)?.entrega;
      if (!entrega) throw new ErrorCuenta('Aún no entregamos en el municipio de esa dirección.');
      const ventana = entrega.ventanas.find((v) => v.inicio === horaInicio);
      if (!ventana) throw new ErrorCuenta('Elige uno de los horarios de entrega de tu zona.');
      if (!fechasDeEntrega(hoy()).includes(fecha))
        throw new ErrorCuenta('Elige una fecha de entrega entre mañana y los próximos 7 días.');
      if (lineas.length === 0) throw new ErrorCuenta('Tu carrito está vacío.');
      if (lineas.some((l) => !Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > 1000))
        throw new ErrorCuenta('Revisa las cantidades de tu carrito.');
      if (new Set(lineas.map((l) => l.productoId)).size !== lineas.length)
        throw new ErrorCuenta('Revisa tu carrito: hay productos repetidos.');

      const pedidas = lineas.map((l) => ({ ...l, producto: PRODUCTOS.find((p) => p.id === l.productoId) }));
      if (pedidas.some((l) => !l.producto || PAUSADOS.has(l.producto.id) || !validada(l.producto.finca.id)))
        throw new ErrorCuenta('Algunos productos de tu carrito ya no están disponibles. Revisa tu carrito.');
      const listas = pedidas as { productoId: string; cantidad: number; producto: Producto }[];
      const falta = listas
        .filter((l) => l.cantidad > Math.floor(l.producto.disponible))
        .sort((a, b) => a.producto.nombre.localeCompare(b.producto.nombre, 'es'))[0];
      if (falta) {
        const quedan = Math.floor(falta.producto.disponible);
        throw new ErrorCuenta(
          quedan === 0
            ? `${falta.producto.nombre} se agotó. Quítalo de tu carrito para continuar.`
            : `Solo quedan ${quedan} ${falta.producto.unidad} de ${falta.producto.nombre}. Ajusta la cantidad.`,
        );
      }

      const porFinca = new Map<string, { finca: Producto['finca']; grupo: typeof listas }>();
      for (const l of listas) {
        const actual = porFinca.get(l.producto.finca.id) ?? { finca: l.producto.finca, grupo: [] };
        actual.grupo.push(l);
        porFinca.set(l.producto.finca.id, actual);
      }
      const nuevos: Pedido[] = [...porFinca.values()]
        .map(({ finca, grupo }) => {
          return {
            id: `pedido-demo-${++serie}`,
            numero: 0,
            finca: { id: finca.id, slug: finca.slug, nombre: finca.nombre },
            estado: 'recibido' as const,
            motivoRechazo: null,
            conductor: null,
            entrega: {
              direccion: destino.direccion,
              indicaciones: destino.indicaciones,
              municipio: destino.municipio,
              fecha,
              inicio: ventana.inicio,
              fin: ventana.fin,
            },
            costoEnvio: entrega.costoEnvio,
            subtotal: grupo.reduce((s, l) => s + l.producto.precio * l.cantidad, 0),
            lineas: grupo
              .map(({ producto: p, cantidad }) => ({ productoId: p.id, nombre: p.nombre, unidad: p.unidad, precio: p.precio, cantidad }))
              .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
            creadoEn: new Date().toISOString(),
          };
        })
        .sort((a, b) => a.finca.nombre.localeCompare(b.finca.nombre, 'es'));
      for (const p of nuevos) p.numero = ++numero;

      // Todo validado: ahora sí se descuenta el inventario.
      for (const { producto, cantidad } of listas) producto.disponible -= cantidad;
      porCuenta.set(perfil.id, [...nuevos.toReversed(), ...delUsuario(perfil.id)]);
      return nuevos.map(({ id, numero: n }) => ({ id, numero: n }));
    },

    async cancelar(id) {
      const pedido = delUsuario(exigir().perfil.id).find((p) => p.id === id);
      if (!pedido) throw new ErrorCuenta('No encontramos ese pedido.');
      if (!puedeCancelar(pedido.estado))
        throw new ErrorCuenta('Este pedido ya no se puede cancelar: la finca ya empezó a prepararlo.');
      pedido.estado = 'cancelado';
      for (const l of pedido.lineas) {
        const producto = PRODUCTOS.find((p) => p.id === l.productoId);
        if (producto) producto.disponible += l.cantidad;
      }
    },
  };
}
