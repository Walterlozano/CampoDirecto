import { formatoFecha, type EstadoPedido, type Pedido } from './pedidos.ts';

export interface Aviso {
  titulo: string;
  cuerpo: string;
  /** Ruta interna que se abre al tocar el aviso. */
  url: string;
  /** Un aviso nuevo con la misma etiqueta reemplaza al anterior en vez de apilarse. */
  etiqueta: string;
}

export type EstadosVistos = Map<string, EstadoPedido>;

export const estadosDe = (pedidos: Pedido[]): EstadosVistos => new Map(pedidos.map((p) => [p.id, p.estado]));

const PARA_COMPRADOR: Partial<Record<EstadoPedido, (p: Pedido) => Omit<Aviso, 'url' | 'etiqueta'>>> = {
  preparando: (p) => ({ titulo: `Tu pedido #${p.numero} ya se está preparando`, cuerpo: p.finca.nombre }),
  en_camino: (p) => ({
    titulo: `Tu pedido #${p.numero} va en camino`,
    cuerpo: p.conductor ? `Lo lleva ${p.conductor}.` : `Sale de ${p.finca.nombre}.`,
  }),
  entregado: (p) => ({ titulo: `Tu pedido #${p.numero} fue entregado`, cuerpo: '¡Que lo disfrutes!' }),
  rechazado: (p) => ({
    titulo: `${p.finca.nombre} no pudo atender tu pedido #${p.numero}`,
    cuerpo: p.motivoRechazo ?? '',
  }),
};

/**
 * Qué avisar comparando lo que se vio antes con lo que hay ahora. Sin nada visto antes no se avisa:
 * así, al abrir la app, no llegan avisos de cosas viejas.
 */
export function avisosDePedidos(
  antes: EstadosVistos | undefined,
  ahora: Pedido[],
  rol: 'comprador' | 'productor',
): Aviso[] {
  if (!antes) return [];
  const avisos: Aviso[] = [];
  for (const p of ahora) {
    const previo = antes.get(p.id);
    if (previo === p.estado) continue;
    const etiqueta = `pedido-${p.id}`;
    if (rol === 'comprador') {
      // Los pedidos nuevos los creó la misma persona: no hace falta avisarle.
      const texto = previo && PARA_COMPRADOR[p.estado]?.(p);
      if (texto) avisos.push({ ...texto, url: '/pedidos', etiqueta });
    } else if (!previo && p.estado === 'recibido') {
      const n = p.lineas.length;
      avisos.push({
        titulo: `Nuevo pedido #${p.numero}`,
        cuerpo: `${n} ${n === 1 ? 'producto' : 'productos'} para entregar el ${formatoFecha(p.entrega.fecha)}.`,
        url: '/mi-finca',
        etiqueta,
      });
    } else if (previo && p.estado === 'cancelado') {
      avisos.push({ titulo: `El comprador canceló el pedido #${p.numero}`, cuerpo: 'Ya no tienes que prepararlo.', url: '/mi-finca', etiqueta });
    }
  }
  return avisos;
}
