import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';
import { CONTRASENA_DEMO, crearCuentasEjemplo } from '../src/datos/cuentas-ejemplo.ts';
import { PRODUCTOS } from '../src/datos/ejemplo.ts';
import { crearPedidosEjemplo } from '../src/datos/pedidos-ejemplo.ts';
import { crearPedidosSupabase } from '../src/datos/pedidos-supabase.ts';
import { ErrorCuenta } from '../src/dominio/cuentas.ts';
import {
  fechasDeEntrega,
  formatoFecha,
  pasosSeguimiento,
  puedeCancelar,
  separarPedidos,
  totalPedido,
  type Pedido,
} from '../src/dominio/pedidos.ts';

describe('reglas de pedidos', () => {
  it('marca los pasos hechos, el actual y los pendientes', () => {
    const marcas = (e: Parameters<typeof pasosSeguimiento>[0]) => pasosSeguimiento(e)?.map((p) => p.marca);
    expect(marcas('recibido')).toEqual(['actual', 'pendiente', 'pendiente', 'pendiente']);
    expect(marcas('en_camino')).toEqual(['hecho', 'hecho', 'actual', 'pendiente']);
    expect(marcas('entregado')).toEqual(['hecho', 'hecho', 'hecho', 'hecho']);
    expect(pasosSeguimiento('rechazado')).toBeNull();
    expect(pasosSeguimiento('cancelado')).toBeNull();
  });

  it('solo se cancela lo recibido', () => {
    expect(puedeCancelar('recibido')).toBe(true);
    for (const e of ['preparando', 'en_camino', 'entregado', 'rechazado', 'cancelado'] as const)
      expect(puedeCancelar(e)).toBe(false);
  });

  it('ofrece de mañana a siete días, también al cambiar de mes y de año', () => {
    expect(fechasDeEntrega(new Date(2026, 11, 28, 23, 30))).toEqual([
      '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04',
    ]);
    expect(formatoFecha('2026-12-15')).toMatch(/martes.*15 de diciembre/);
  });

  it('separa en curso de historial y suma el envío', () => {
    const p = (estado: Pedido['estado']) => ({ estado }) as Pedido;
    const { abiertos, cerrados } = separarPedidos([p('recibido'), p('entregado'), p('en_camino'), p('cancelado')]);
    expect(abiertos.map((x) => x.estado)).toEqual(['recibido', 'en_camino']);
    expect(cerrados.map((x) => x.estado)).toEqual(['entregado', 'cancelado']);
    expect(totalPedido({ subtotal: 6400, costoEnvio: 4000 })).toBe(10400);
  });
});

describe('pedidos de demostración', () => {
  const hoy = new Date(2026, 11, 11);
  const [manana] = fechasDeEntrega(hoy);
  const producto = (slug: string) => {
    const p = PRODUCTOS.find((x) => x.slug === slug);
    if (!p) throw new Error(slug);
    return p;
  };
  // El inventario de ejemplo es compartido: se restaura al final.
  const inicial = new Map(PRODUCTOS.map((p) => [p.id, p.disponible]));
  afterAll(() => {
    for (const p of PRODUCTOS) p.disponible = inicial.get(p.id) ?? p.disponible;
  });

  async function preparar(correo = 'comprador@ejemplo.com') {
    const cuentas = crearCuentasEjemplo();
    const pedidos = crearPedidosEjemplo(() => cuentas.sesion(), () => hoy);
    await cuentas.ingresar(correo, CONTRASENA_DEMO);
    const [direccion] = await cuentas.direcciones();
    return { cuentas, pedidos, direccionId: direccion?.id ?? '' };
  }

  it('crea un pedido por finca, descuenta el inventario y cancela devolviéndolo', async () => {
    const { pedidos, direccionId } = await preparar();
    const [tomate, cebolla] = [producto('tomate-chonto'), producto('cebolla-larga')];
    const [antesTomate, antesCebolla] = [tomate.disponible, cebolla.disponible];

    const creados = await pedidos.crear({
      direccionId,
      fecha: manana ?? '',
      horaInicio: '08:00',
      lineas: [
        { productoId: tomate.id, cantidad: 2 },
        { productoId: cebolla.id, cantidad: 3 },
      ],
    });
    expect(creados.map((c) => c.numero)).toEqual([1001, 1002]);
    expect(tomate.disponible).toBe(antesTomate - 2);
    expect(cebolla.disponible).toBe(antesCebolla - 3);

    const mios = await pedidos.misPedidos();
    expect(mios.map((p) => [p.finca.nombre, p.subtotal, p.costoEnvio, p.estado])).toEqual([
      ['Finca La Esperanza', 6400, 4000, 'recibido'],
      ['Finca El Mirador', 7500, 4000, 'recibido'],
    ]);
    expect(mios[0]?.entrega).toMatchObject({ fecha: manana, inicio: '08:00', fin: '10:00', municipio: { id: 'tulua' } });

    const esperanza = mios.find((p) => p.finca.nombre === 'Finca La Esperanza');
    await pedidos.cancelar(esperanza?.id ?? '');
    expect(tomate.disponible).toBe(antesTomate);
    await expect(pedidos.cancelar(esperanza?.id ?? '')).rejects.toThrow('ya no se puede cancelar');
    expect((await pedidos.misPedidos()).map((p) => p.estado)).toEqual(['cancelado', 'recibido']);
  });

  it('valida como la base de datos y no deja nada a medias', async () => {
    const { pedidos, direccionId } = await preparar();
    const tomate = producto('tomate-chonto');
    const base = { direccionId, fecha: manana ?? '', horaInicio: '08:00', lineas: [{ productoId: tomate.id, cantidad: 1 }] };
    const antes = tomate.disponible;
    const casos: [Partial<typeof base>, string][] = [
      [{ direccionId: 'otra' }, 'tus direcciones'],
      [{ fecha: '2026-12-11' }, 'mañana'],
      [{ horaInicio: '09:00' }, 'horarios'],
      [{ lineas: [] }, 'vacío'],
      [{ lineas: [{ productoId: tomate.id, cantidad: 1.5 }] }, 'cantidades'],
      [{ lineas: [{ productoId: tomate.id, cantidad: 1 }, { productoId: tomate.id, cantidad: 1 }] }, 'repetidos'],
      [{ lineas: [{ productoId: producto('habichuela').id, cantidad: 1 }] }, 'se agotó'],
      [{ lineas: [{ productoId: producto('espinaca').id, cantidad: 1 }] }, 'ya no están disponibles'],
      [
        { lineas: [{ productoId: tomate.id, cantidad: 1 }, { productoId: producto('cebolla-larga').id, cantidad: 999 }] },
        'Solo quedan',
      ],
    ];
    for (const [cambio, mensaje] of casos) {
      const intento = pedidos.crear({ ...base, ...cambio });
      await expect(intento).rejects.toBeInstanceOf(ErrorCuenta);
      await expect(intento).rejects.toThrow(mensaje);
    }
    expect(tomate.disponible).toBe(antes);
    expect(await pedidos.misPedidos()).toEqual([]);
  });

  it('un productor no compra y sin sesión no hay pedidos', async () => {
    const { cuentas, pedidos } = await preparar('productor@ejemplo.com');
    await expect(
      pedidos.crear({ direccionId: 'x', fecha: manana ?? '', horaInicio: '08:00', lineas: [] }),
    ).rejects.toThrow('comprador');
    await cuentas.salir();
    await expect(pedidos.misPedidos()).rejects.toThrow('Ingresa');
  });
});

describe('pedidos de Supabase', () => {
  const original = globalThis.fetch;
  afterAll(() => {
    globalThis.fetch = original;
  });
  const responder = (datos: unknown, estado = 200) => {
    globalThis.fetch = async () => Response.json(datos, { status: estado });
  };
  const servicio = () => crearPedidosSupabase(createClient('https://ejemplo.supabase.co', 'clave'));

  it('traduce las filas al modelo de la app', async () => {
    responder([
      {
        id: 'p1', numero: 7, estado: 'en_camino', motivo_rechazo: null, conductor: 'Don José',
        finca_id: 'f1', finca_nombre: 'Finca La Esperanza', finca: null,
        direccion: 'Calle 5', indicaciones: '', municipio: { id: 'tulua', nombre: 'Tuluá' },
        fecha_entrega: '2026-12-15', hora_inicio: '14:00:00', hora_fin: '16:00:00',
        costo_envio: 4000, subtotal: 6400, creado_en: '2026-12-11T15:00:00Z',
        lineas: [
          { producto_id: 'b', nombre: 'Tomate chonto', unidad: 'kg', precio: 3200, cantidad: 2 },
          { producto_id: 'a', nombre: 'Cilantro', unidad: 'manojo', precio: 1500, cantidad: 1 },
        ],
      },
    ]);
    const [pedido] = await servicio().misPedidos();
    expect(pedido).toMatchObject({
      numero: 7,
      finca: { id: 'f1', slug: null, nombre: 'Finca La Esperanza' },
      conductor: 'Don José',
      entrega: { inicio: '14:00', fin: '16:00', fecha: '2026-12-15' },
      costoEnvio: 4000,
    });
    expect(pedido?.lineas.map((l) => l.nombre)).toEqual(['Cilantro', 'Tomate chonto']);
  });

  it('muestra los mensajes de la base de datos y oculta los técnicos', async () => {
    responder({ code: 'P0001', message: 'Solo quedan 3 kg de Mora. Ajusta la cantidad.' }, 400);
    const datos = { direccionId: 'd', fecha: '2026-12-12', horaInicio: '08:00', lineas: [{ productoId: 'p', cantidad: 9 }] };
    await expect(servicio().crear(datos)).rejects.toThrow('Solo quedan 3 kg de Mora');

    responder({ code: '42501', message: 'permission denied for function crear_pedidos' }, 401);
    const fallo = servicio().crear(datos);
    await expect(fallo).rejects.toBeInstanceOf(ErrorCuenta);
    await expect(fallo).rejects.toThrow('Revisa tu conexión');

    responder([{ creado_id: 'n1', creado_numero: 41 }, { creado_id: 'n2', creado_numero: 42 }]);
    expect(await servicio().crear(datos)).toEqual([
      { id: 'n1', numero: 41 },
      { id: 'n2', numero: 42 },
    ]);
  });
});
