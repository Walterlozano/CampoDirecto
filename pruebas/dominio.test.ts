import { describe, expect, it } from 'vitest';
import { PRODUCTOS, ZONAS } from '../src/datos/ejemplo.ts';
import { repositorioEjemplo } from '../src/datos/repositorio-ejemplo.ts';
import { agregar, leerLineas, ponerCantidad, resumirCarrito } from '../src/dominio/carrito.ts';
import { verificarCobertura } from '../src/dominio/cobertura.ts';
import { filtrarProductos, leerFiltros, leerOrden, ordenarProductos } from '../src/dominio/filtros.ts';
import { formatoCantidad, formatoHora, formatoPrecio } from '../src/dominio/formato.ts';
import { menuPorRol, opcionActiva, puedeComprar } from '../src/dominio/menu.ts';
import { ROLES } from '../src/dominio/tipos.ts';

const producto = (slug: string) => {
  const p = PRODUCTOS.find((x) => x.slug === slug);
  if (!p) throw new Error(slug);
  return p;
};
const buscar = (consulta: string) =>
  filtrarProductos(PRODUCTOS, leerFiltros(new URLSearchParams(consulta))).map((p) => p.slug);

describe('formato', () => {
  it('precios, cantidades y horas', () => {
    expect(formatoPrecio(3200)).toBe('$3.200');
    expect(formatoCantidad(120, 'kg')).toBe('120 kg');
    expect(formatoCantidad(1, 'manojo')).toBe('1 manojo');
    expect(formatoCantidad(2, 'manojo')).toBe('2 manojos');
    expect(formatoHora('14:00')).toBe('2:00 p. m.');
    expect(formatoHora('08:30')).toBe('8:30 a. m.');
    expect(formatoHora('12:00')).toBe('12:00 p. m.');
    expect(formatoHora('00:15')).toBe('12:15 a. m.');
  });
});

describe('búsqueda y filtros', () => {
  it('ignora tildes y mayúsculas, y busca por finca', () => {
    expect(buscar('q=MARACUYA')).toEqual(['maracuya']);
    expect(buscar('q=limón tahiti')).toEqual(['limon-tahiti']);
    expect(buscar('q=mirador')).toEqual(['cebolla-larga', 'cilantro', 'zanahoria']);
  });
  it('combina filtros', () => {
    expect(buscar('categoria=frutas&municipio=trujillo&precioMax=5200&cultivo=agroecologico')).toEqual([
      'lulo',
      'maracuya',
    ]);
  });
  it('ignora valores inválidos', () => {
    expect(buscar('categoria=xx&cultivo=xx&precioMax=abc')).toHaveLength(PRODUCTOS.length);
    expect(buscar('precioMax=-5')).toHaveLength(PRODUCTOS.length);
  });
});

it('ordena y deja los agotados al final', () => {
  const orden = (o: string) =>
    ordenarProductos(PRODUCTOS, leerOrden(new URLSearchParams({ orden: o }))).map((p) => p.slug);
  expect(orden('precio-asc')[0]).toBe('cilantro');
  expect(orden('precio-desc')[0]).toBe('aguacate-hass');
  expect(orden('toString')[0]).toBe('tomate-chonto');
  for (const o of ['recientes', 'precio-asc', 'precio-desc', 'nombre']) expect(orden(o).at(-1)).toBe('habichuela');
});

describe('cobertura', () => {
  it('distingue cubierto, sin cobertura y desconocido', () => {
    expect(verificarCobertura(ZONAS, '  tulua ')).toMatchObject({ tipo: 'cubierto', entrega: { costoEnvio: 4000 } });
    expect(verificarCobertura(ZONAS, 'Buga').tipo).toBe('cubierto');
    expect(verificarCobertura(ZONAS, 'San Pedro').tipo).toBe('cubierto');
    expect(verificarCobertura(ZONAS, 'Cali').tipo).toBe('sin-cobertura');
    expect(verificarCobertura(ZONAS, 'Bogotá').tipo).toBe('desconocido');
  });
});

describe('menú por rol', () => {
  it('siempre tiene cinco opciones y solo cambia la tercera', () => {
    const base = menuPorRol('comprador');
    for (const rol of ROLES) {
      const menu = menuPorRol(rol);
      expect(menu).toHaveLength(5);
      menu.forEach((o, i) => i !== 2 && expect(o).toEqual(base[i]));
    }
    expect(menuPorRol('productor')[2]?.nombre).toBe('Mi finca');
    expect(menuPorRol('administrador')[2]?.nombre).toBe('Administración');
  });
  it('marca una sola sección activa', () => {
    const activas = (ruta: string) => menuPorRol('comprador').filter((o) => opcionActiva(o, ruta)).map((o) => o.corto);
    expect(activas('/')).toEqual(['Productos']);
    expect(activas('/productos/yuca')).toEqual(['Productos']);
    expect(activas('/productores/finca-villa-luz')).toEqual(['Productores']);
    expect(activas('/carrito')).toEqual(['Pedidos']);
    expect(activas('/ayuda/entregas')).toEqual(['Ayuda']);
  });
  it('productores y administradores no compran', () => {
    expect(ROLES.filter(puedeComprar)).toEqual(['visitante', 'comprador']);
  });
});

describe('carrito', () => {
  const tomate = producto('tomate-chonto');
  it('acumula sin pasar de lo disponible', () => {
    let lineas = agregar([], tomate, 100);
    lineas = agregar(lineas, tomate, 100);
    expect(lineas).toEqual([{ productoId: tomate.id, cantidad: 120 }]);
  });
  it('no agrega agotados y quita al llegar a cero', () => {
    expect(agregar([], producto('habichuela'), 1)).toEqual([]);
    expect(ponerCantidad(agregar([], tomate, 2), tomate, 0)).toEqual([]);
  });
  it('agrupa por finca, suma y aparta lo que ya no existe', () => {
    const r = resumirCarrito(
      [
        { productoId: tomate.id, cantidad: 2 },
        { productoId: producto('yuca').id, cantidad: 1 },
        { productoId: producto('pimenton-rojo').id, cantidad: 99 },
        { productoId: 'borrado', cantidad: 1 },
      ],
      PRODUCTOS,
    );
    expect(r.grupos.map((g) => [g.finca.nombre, g.subtotal])).toEqual([
      ['Finca La Esperanza', 2 * 3200 + 99 * 5400],
      ['Finca Villa Luz', 2200],
    ]);
    expect(r.total).toBe(6400 + 534600 + 2200);
    expect(r.grupos[0]?.lineas.map((l) => l.excede)).toEqual([false, true]);
    expect(r.noDisponibles).toEqual(['borrado']);
  });
  it('descarta datos guardados dañados', () => {
    expect(leerLineas(null)).toEqual([]);
    expect(leerLineas('{{')).toEqual([]);
    expect(leerLineas('{"a":1}')).toEqual([]);
    expect(
      leerLineas('[null,{"productoId":"a","cantidad":2},{"productoId":"a","cantidad":1},{"productoId":"b","cantidad":-1}]'),
    ).toEqual([{ productoId: 'a', cantidad: 2 }]);
  });
});

it('los datos de ejemplo ocultan las fincas sin validar', async () => {
  expect((await repositorioEjemplo.fincas()).map((f) => f.slug)).not.toContain('finca-san-isidro');
  expect((await repositorioEjemplo.productos()).map((p) => p.slug)).not.toContain('espinaca');
});
