import { describe, expect, it } from 'vitest';
import { avisosDePedidos, estadosDe } from '../src/dominio/avisos.ts';
import type { EstadoPedido, Pedido } from '../src/dominio/pedidos.ts';

const pedido = (id: string, estado: EstadoPedido, cambios: Partial<Pedido> = {}): Pedido => ({
  id,
  numero: 1000 + Number(id),
  finca: { id: 'f1', slug: 'finca-la-esperanza', nombre: 'Finca La Esperanza' },
  estado,
  motivoRechazo: null,
  conductor: null,
  entrega: {
    direccion: 'Carrera 1',
    indicaciones: '',
    municipio: { id: 'tulua', nombre: 'Tuluá' },
    fecha: '2026-12-15',
    inicio: '08:00',
    fin: '10:00',
  },
  costoEnvio: 4000,
  subtotal: 9400,
  lineas: [{ productoId: 'p1', nombre: 'Tomate', unidad: 'kg', precio: 4700, cantidad: 2 }],
  creadoEn: '2026-12-14T12:00:00Z',
  ...cambios,
});

describe('avisos de pedidos', () => {
  it('la primera revisión no avisa: no llegan avisos de cosas viejas al abrir la app', () => {
    expect(avisosDePedidos(undefined, [pedido('1', 'en_camino')], 'comprador')).toEqual([]);
    expect(avisosDePedidos(undefined, [pedido('1', 'recibido')], 'productor')).toEqual([]);
  });

  it('al comprador le avisa cada paso de su pedido, y el motivo si lo rechazan', () => {
    const antes = estadosDe([pedido('1', 'recibido'), pedido('2', 'preparando'), pedido('3', 'recibido')]);
    const ahora = [
      pedido('1', 'preparando'),
      pedido('2', 'en_camino', { conductor: 'Don Jairo' }),
      pedido('3', 'rechazado', { motivoRechazo: 'Se dañó la cosecha' }),
      pedido('4', 'recibido'),
    ];
    expect(avisosDePedidos(antes, ahora, 'comprador')).toEqual([
      { titulo: 'Tu pedido #1001 ya se está preparando', cuerpo: 'Finca La Esperanza', url: '/pedidos', etiqueta: 'pedido-1' },
      { titulo: 'Tu pedido #1002 va en camino', cuerpo: 'Lo lleva Don Jairo.', url: '/pedidos', etiqueta: 'pedido-2' },
      {
        titulo: 'Finca La Esperanza no pudo atender tu pedido #1003',
        cuerpo: 'Se dañó la cosecha',
        url: '/pedidos',
        etiqueta: 'pedido-3',
      },
    ]);
  });

  it('al productor le avisa los pedidos nuevos y las cancelaciones, no sus propios cambios', () => {
    const antes = estadosDe([pedido('1', 'recibido'), pedido('2', 'recibido')]);
    const ahora = [pedido('1', 'preparando'), pedido('2', 'cancelado'), pedido('3', 'recibido')];
    const avisos = avisosDePedidos(antes, ahora, 'productor');
    expect(avisos.map((a) => a.titulo)).toEqual(['El comprador canceló el pedido #1002', 'Nuevo pedido #1003']);
    expect(avisos[1]).toMatchObject({ url: '/mi-finca', cuerpo: expect.stringMatching(/^1 producto para entregar el /) });
  });

  it('sin cambios no hay avisos', () => {
    const pedidos = [pedido('1', 'entregado'), pedido('2', 'recibido')];
    expect(avisosDePedidos(estadosDe(pedidos), pedidos, 'comprador')).toEqual([]);
    expect(avisosDePedidos(estadosDe(pedidos), pedidos, 'productor')).toEqual([]);
  });
});
