import { afterAll, describe, expect, it } from 'vitest';
import { CONTRASENA_DEMO, crearCuentasEjemplo } from '../src/datos/cuentas-ejemplo.ts';
import { crearAdministracionEjemplo } from '../src/datos/administracion-ejemplo.ts';
import { FINCAS, PAUSADOS, PRODUCTOS } from '../src/datos/ejemplo.ts';
import { crearFincaEjemplo } from '../src/datos/finca-ejemplo.ts';
import { crearPedidosEjemplo } from '../src/datos/pedidos-ejemplo.ts';
import { repositorioEjemplo } from '../src/datos/repositorio-ejemplo.ts';
import { calcularMetricas, indicadores } from '../src/dominio/administracion.ts';
import {
  puedeRechazar,
  resumenFinca,
  revisarMotivo,
  revisarProducto,
  siguienteEstado,
  type DatosProducto,
  type ProductoPropio,
} from '../src/dominio/finca.ts';
import { fechasDeEntrega, type Pedido } from '../src/dominio/pedidos.ts';

const datos = (cambios: Partial<DatosProducto> = {}): DatosProducto => ({
  nombre: 'Ñame espino',
  descripcion: '',
  categoria: 'tuberculos',
  tipoCultivo: 'tradicional',
  precio: 2600,
  unidad: 'kg',
  disponible: 10,
  publicado: true,
  ...cambios,
});

describe('reglas del panel del productor', () => {
  it('sigue el camino del pedido y se detiene al terminar', () => {
    expect(siguienteEstado('recibido')).toBe('preparando');
    expect(siguienteEstado('preparando')).toBe('en_camino');
    expect(siguienteEstado('en_camino')).toBe('entregado');
    for (const fin of ['entregado', 'rechazado', 'cancelado'] as const) expect(siguienteEstado(fin)).toBeNull();
  });

  it('solo se rechaza lo que sigue en la finca', () => {
    expect(puedeRechazar('recibido')).toBe(true);
    expect(puedeRechazar('preparando')).toBe(true);
    for (const e of ['en_camino', 'entregado', 'rechazado', 'cancelado'] as const) expect(puedeRechazar(e)).toBe(false);
  });

  it('revisa productos y motivos con los mismos límites que la base de datos', () => {
    expect(revisarProducto(datos())).toBeNull();
    expect(revisarProducto(datos({ nombre: ' a ' }))).toMatch(/nombre/);
    expect(revisarProducto(datos({ precio: 99 }))).toMatch(/precio/);
    expect(revisarProducto(datos({ precio: 2500.5 }))).toMatch(/precio/);
    expect(revisarProducto(datos({ disponible: 1.5 }))).toMatch(/entero/);
    expect(revisarProducto(datos({ disponible: -1 }))).toMatch(/entero/);
    expect(revisarProducto(datos({ unidad: 'bulto' as never }))).toMatch(/unidad/);
    expect(revisarMotivo('  no ')).toMatch(/motivo/);
    expect(revisarMotivo('Se dañó la cosecha')).toBeNull();
  });

  it('resume lo pendiente, lo vendido y lo agotado', () => {
    const pedido = (estado: Pedido['estado'], subtotal: number) => ({ estado, subtotal }) as Pedido;
    const producto = (publicado: boolean, disponible: number) => ({ publicado, disponible }) as ProductoPropio;
    expect(
      resumenFinca(
        [pedido('recibido', 1), pedido('recibido', 1), pedido('en_camino', 1), pedido('entregado', 7000), pedido('rechazado', 9)],
        [producto(true, 5), producto(true, 0), producto(false, 0)],
      ),
    ).toEqual({ porAtender: 2, enCurso: 1, vendido: 7000, publicados: 2, agotados: 1 });
  });
});

describe('panel del productor de demostración', () => {
  const hoy = new Date(2026, 11, 11);
  // Fincas, inventario, catálogo y pausas de ejemplo son compartidos: se restauran al final.
  const inicial = new Map(PRODUCTOS.map((p) => [p.id, p.disponible]));
  const cuantos = PRODUCTOS.length;
  const fincas = FINCAS.length;
  afterAll(() => {
    FINCAS.splice(fincas);
    PRODUCTOS.splice(cuantos);
    for (const p of PRODUCTOS) p.disponible = inicial.get(p.id) ?? p.disponible;
    PAUSADOS.clear();
  });

  async function preparar() {
    const cuentas = crearCuentasEjemplo();
    const pedidos = crearPedidosEjemplo(() => cuentas.sesion(), () => hoy);
    const finca = crearFincaEjemplo(() => cuentas.sesion(), () => pedidos.todos());
    await cuentas.ingresar('comprador@ejemplo.com', CONTRASENA_DEMO);
    const [direccion] = await cuentas.direcciones();
    const tomate = PRODUCTOS.find((p) => p.slug === 'tomate-chonto');
    if (!tomate || !direccion) throw new Error('faltan datos de ejemplo');
    const [creado] = await pedidos.crear({
      direccionId: direccion.id,
      fecha: fechasDeEntrega(hoy)[0] ?? '',
      horaInicio: '08:00',
      lineas: [{ productoId: tomate.id, cantidad: 3 }],
    });
    await cuentas.ingresar('productor@ejemplo.com', CONTRASENA_DEMO);
    return { cuentas, pedidos, finca, tomate, id: creado?.id ?? '' };
  }

  it('el productor ve el pedido de su finca y lo lleva hasta entregado', async () => {
    const { finca, id } = await preparar();
    const [recibido] = await finca.pedidosRecibidos();
    expect(recibido).toMatchObject({ id, estado: 'recibido', finca: { nombre: 'Finca La Esperanza' } });
    expect(await finca.avanzarPedido(id)).toBe('preparando');
    expect(await finca.avanzarPedido(id, '  Don Jairo ')).toBe('en_camino');
    expect(await finca.avanzarPedido(id, 'Otra persona')).toBe('entregado');
    expect((await finca.pedidosRecibidos())[0]).toMatchObject({ estado: 'entregado', conductor: 'Don Jairo' });
    await expect(finca.avanzarPedido(id)).rejects.toThrow(/ya terminó/);
  });

  it('rechazar pide motivo, devuelve el inventario y el comprador ve por qué', async () => {
    const { cuentas, pedidos, finca, tomate, id } = await preparar();
    const antes = tomate.disponible;
    await expect(finca.rechazarPedido(id, ' ')).rejects.toThrow(/motivo/);
    await finca.rechazarPedido(id, ' Se dañó la cosecha ');
    expect(tomate.disponible).toBe(antes + 3);
    await expect(finca.rechazarPedido(id, 'Otra vez')).rejects.toThrow(/ya no se puede rechazar/);
    await cuentas.ingresar('comprador@ejemplo.com', CONTRASENA_DEMO);
    expect((await pedidos.misPedidos())[0]).toMatchObject({ estado: 'rechazado', motivoRechazo: 'Se dañó la cosecha' });
  });

  it('crea y pausa productos: el público solo ve los publicados', async () => {
    const { finca } = await preparar();
    const id = await finca.guardarProducto(datos({ nombre: '  Ñame espino ' }));
    const nuevo = (await finca.misProductos()).find((p) => p.id === id);
    expect(nuevo).toMatchObject({ nombre: 'Ñame espino', publicado: true, finca: { nombre: 'Finca La Esperanza' } });
    expect(nuevo?.slug).toMatch(/^name-espino-/);
    expect((await repositorioEjemplo.productos()).some((p) => p.id === id)).toBe(true);

    await finca.guardarProducto(datos({ publicado: false, precio: 3000 }), id);
    expect((await finca.misProductos()).find((p) => p.id === id)).toMatchObject({ publicado: false, precio: 3000 });
    expect((await repositorioEjemplo.productos()).some((p) => p.id === id)).toBe(false);

    await expect(finca.guardarProducto(datos({ precio: 10 }))).rejects.toThrow(/precio/);
    const ajeno = PRODUCTOS.find((p) => p.slug === 'cebolla-larga')?.id;
    await expect(finca.guardarProducto(datos(), ajeno)).rejects.toThrow(/No encontramos/);
  });

  it('sin finca validada no hay panel, y un comprador tampoco lo usa', async () => {
    const { cuentas, finca, id } = await preparar();
    await cuentas.registrar({ rol: 'productor', nombre: 'Nuevo', correo: 'nuevo@ejemplo.com', contrasena: 'x'.repeat(8), finca: 'Finca Nueva', municipioId: 'tulua' });
    await expect(finca.pedidosRecibidos()).rejects.toThrow(/validada/);
    await expect(finca.guardarProducto(datos())).rejects.toThrow(/validada/);
    await cuentas.ingresar('comprador@ejemplo.com', CONTRASENA_DEMO);
    await expect(finca.avanzarPedido(id)).rejects.toThrow(/validada/);
    await cuentas.salir();
    await expect(finca.misProductos()).rejects.toThrow(/Ingresa/);
  });

  it('el administrador valida la finca nueva y desde ahí puede vender', async () => {
    const { cuentas, finca, pedidos } = await preparar();
    const admin = crearAdministracionEjemplo(() => cuentas.sesion(), (id) => cuentas.propietario(id), {
      roles: () => cuentas.roles(),
      pedidos: () => pedidos.conComprador(),
      hoy: () => hoy,
    });
    await cuentas.registrar({ rol: 'productor', nombre: 'Rosa', correo: 'rosa@ejemplo.com', contrasena: 'x'.repeat(8), finca: 'Finca El Guamo', municipioId: 'tulua' });
    expect(await cuentas.miFinca()).toMatchObject({ nombre: 'Finca El Guamo', estado: 'pendiente' });
    await expect(admin.fincas()).rejects.toThrow(/Solo un administrador/);

    await cuentas.ingresar('admin@ejemplo.com', CONTRASENA_DEMO);
    const lista = await admin.fincas();
    const guamo = lista.find((f) => f.nombre === 'Finca El Guamo');
    expect(lista[0]?.estado).toBe('pendiente');
    expect(guamo).toMatchObject({ estado: 'pendiente', productor: 'Rosa', productos: 0 });
    expect(lista.find((f) => f.nombre === 'Finca La Esperanza')).toMatchObject({ productor: 'Productor de ejemplo' });
    await admin.revisarFinca(guamo?.id ?? '', 'validada');
    expect((await repositorioEjemplo.fincas()).some((f) => f.id === guamo?.id)).toBe(true);

    await cuentas.ingresar('rosa@ejemplo.com', 'x'.repeat(8));
    expect(await cuentas.miFinca()).toMatchObject({ estado: 'validada' });
    const id = await finca.guardarProducto(datos({ nombre: 'Guama' }));
    expect((await repositorioEjemplo.productos()).some((p) => p.id === id)).toBe(true);

    await cuentas.ingresar('admin@ejemplo.com', CONTRASENA_DEMO);
    await admin.revisarFinca(guamo?.id ?? '', 'rechazada');
    expect((await repositorioEjemplo.productos()).some((p) => p.id === id)).toBe(false);
    await expect(admin.revisarFinca('no-existe', 'validada')).rejects.toThrow(/No encontramos/);
  });

  it('las métricas de la administración cuentan pedidos, ventas entregadas y compradores', async () => {
    const { cuentas, finca, pedidos, id } = await preparar();
    const admin = crearAdministracionEjemplo(() => cuentas.sesion(), (f) => cuentas.propietario(f), {
      roles: () => cuentas.roles(),
      pedidos: () => pedidos.conComprador(),
      hoy: () => hoy,
    });
    for (let i = 0; i < 3; i++) await finca.avanzarPedido(id);
    await expect(admin.metricas()).rejects.toThrow(/Solo un administrador/);
    await cuentas.ingresar('admin@ejemplo.com', CONTRASENA_DEMO);
    const m = await admin.metricas();
    const [entregado] = pedidos.todos();
    expect(m).toMatchObject({ pedidos: 1, ultimos7: 1, compradoresConPedido: 1, compradoresQueRepiten: 0 });
    expect(m.porEstado).toMatchObject({ entregado: 1, recibido: 0 });
    expect(m.ventasEntregadas).toBe(entregado?.subtotal);
    expect(m.compradores).toBeGreaterThanOrEqual(1);
    expect(m.publicados).toBe((await repositorioEjemplo.productos()).length);
  });
});

describe('métricas de la plataforma', () => {
  const pedido = (compradorId: string, estado: Pedido['estado'], subtotal: number, creadoEn = '2026-12-10T12:00:00Z') => ({
    compradorId,
    estado,
    subtotal,
    creadoEn,
  });

  it('calcula ventas, recompra, tasa de entrega y ticket promedio', () => {
    const m = calcularMetricas({
      roles: { compradores: 3, productores: 2 },
      pedidos: [
        pedido('ana', 'entregado', 10000),
        pedido('ana', 'entregado', 20000, '2026-11-01T12:00:00Z'),
        pedido('beto', 'rechazado', 5000),
        pedido('carla', 'recibido', 8000),
      ],
      productos: [{ disponible: 4 }, { disponible: 0 }, { disponible: 0.5 }],
      hoy: new Date('2026-12-14T12:00:00Z'),
    });
    expect(m).toMatchObject({
      pedidos: 4,
      ultimos7: 3,
      ventasEntregadas: 30000,
      compradoresConPedido: 3,
      compradoresQueRepiten: 1,
      publicados: 3,
      agotados: 2,
    });
    expect(indicadores(m)).toEqual({ tasaEntrega: 2 / 3, recompra: 1 / 3, ticketPromedio: 15000 });
  });

  it('sin pedidos los indicadores quedan vacíos en lugar de dividir por cero', () => {
    const m = calcularMetricas({ roles: { compradores: 0, productores: 0 }, pedidos: [], productos: [], hoy: new Date() });
    expect(indicadores(m)).toEqual({ tasaEntrega: null, recompra: null, ticketPromedio: null });
  });
});
