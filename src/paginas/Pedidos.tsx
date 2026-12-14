import { useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CalendarDays,
  CircleCheck,
  CircleDot,
  Circle,
  MapPin,
  PackageCheck,
  Truck,
  UserRound,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Cargando, Fallo, MensajeError, MensajeExito, Vacio } from '../componentes/Estados.tsx';
import { useEnvio } from '../componentes/Formulario.tsx';
import { useMisPedidos } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import type { Perfil } from '../dominio/cuentas.ts';
import { formatoCantidad, formatoHora, formatoPrecio } from '../dominio/formato.ts';
import {
  ETIQUETA_ESTADO,
  formatoFecha,
  pasosSeguimiento,
  puedeCancelar,
  separarPedidos,
  totalPedido,
  type EstadoPedido,
  type MarcaPaso,
  type Pedido,
} from '../dominio/pedidos.ts';

/** Color, ícono y texto juntos: el estado nunca depende solo del color. */
export const ESTILO_ESTADO: Record<EstadoPedido, { clase: string; Icono: LucideIcon }> = {
  recibido: { clase: 'bg-verde-claro text-profundo', Icono: CircleCheck },
  preparando: { clase: 'bg-verde-claro text-profundo', Icono: PackageCheck },
  en_camino: { clase: 'bg-ambar-claro text-ambar-oscuro', Icono: Truck },
  entregado: { clase: 'bg-marca text-fondo', Icono: CircleCheck },
  rechazado: { clase: 'border border-error bg-fondo text-error', Icono: XCircle },
  cancelado: { clase: 'bg-relleno text-debil', Icono: Ban },
};

const MARCA: Record<MarcaPaso, { Icono: LucideIcon; clase: string; texto: string }> = {
  hecho: { Icono: CircleCheck, clase: 'text-marca', texto: 'hecho' },
  actual: { Icono: CircleDot, clase: 'bg-ambar-claro text-ambar-oscuro font-semibold', texto: 'estado actual' },
  pendiente: { Icono: Circle, clase: 'text-debil', texto: 'pendiente' },
};

export const creadoEl = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

export function Seguimiento({ estado }: { estado: EstadoPedido }) {
  const pasos = pasosSeguimiento(estado);
  if (!pasos) return null;
  return (
    <ol aria-label="Seguimiento" className="grid gap-2 sm:grid-cols-4">
      {pasos.map(({ estado: paso, marca }) => {
        const { Icono, clase, texto } = MARCA[marca];
        return (
          <li
            key={paso}
            aria-current={marca === 'actual' ? 'step' : undefined}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-apoyo ${clase}`}
          >
            <Icono aria-hidden="true" className="size-5 shrink-0" />
            <span>
              {ETIQUETA_ESTADO[paso]}
              <span className="sr-only"> ({texto})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function TarjetaPedido({ pedido, usuarioId }: { pedido: Pedido; usuarioId: string }) {
  const consultas = useQueryClient();
  const [confirmar, setConfirmar] = useState(false);
  const { enviando, error, enviar } = useEnvio();
  const { clase, Icono } = ESTILO_ESTADO[pedido.estado];
  const idTitulo = `pedido-${pedido.id}`;
  const vigente = pedido.estado !== 'cancelado' && pedido.estado !== 'rechazado';

  const cancelar = () =>
    void enviar(async () => {
      try {
        await (await obtenerServicios()).pedidos.cancelar(pedido.id);
      } finally {
        await Promise.all([
          consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'pedidos'] }),
          consultas.invalidateQueries({ queryKey: ['productos'] }),
        ]);
      }
    });

  return (
    <article aria-labelledby={idTitulo} className="tarjeta flex flex-col gap-5 p-5 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={idTitulo} className="font-titulo text-h4 font-semibold">
            Pedido #{pedido.numero}
          </h3>
          <p className="text-apoyo text-debil">
            {pedido.finca.slug ? (
              <Link to={`/productores/${pedido.finca.slug}`} className="enlace">
                {pedido.finca.nombre}
              </Link>
            ) : (
              pedido.finca.nombre
            )}{' '}
            · hecho el {creadoEl.format(new Date(pedido.creadoEn))}
          </p>
        </div>
        <p className={`insignia text-apoyo ${clase}`}>
          <Icono aria-hidden="true" className="size-4 shrink-0" />
          {ETIQUETA_ESTADO[pedido.estado]}
        </p>
      </header>

      <Seguimiento estado={pedido.estado} />
      {pedido.estado === 'rechazado' && (
        <p className="flex gap-2 rounded-xl border border-error p-3 text-error">
          <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>
            La finca no pudo atender este pedido{pedido.motivoRechazo ? `: ${pedido.motivoRechazo}` : '.'} No se te cobrará nada.
          </span>
        </p>
      )}
      {pedido.estado === 'cancelado' && <p className="text-debil">Cancelaste este pedido. No se te cobrará nada.</p>}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h4 className="font-medium">Entrega</h4>
          <p className="flex gap-2">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
            <span>
              <span className="first-letter:uppercase">{formatoFecha(pedido.entrega.fecha)}</span>
              <span className="block text-apoyo text-debil">
                De {formatoHora(pedido.entrega.inicio)} a {formatoHora(pedido.entrega.fin)}
              </span>
            </span>
          </p>
          <p className="flex gap-2">
            <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
            <span className="wrap-anywhere">
              {pedido.entrega.direccion}, {pedido.entrega.municipio.nombre}
              {pedido.entrega.indicaciones && (
                <span className="block text-apoyo text-debil">{pedido.entrega.indicaciones}</span>
              )}
            </span>
          </p>
          {pedido.conductor && (
            <p className="flex gap-2 text-apoyo">
              <Truck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-marca" />
              Lo lleva {pedido.conductor}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="font-medium">Productos</h4>
          <ul className="flex flex-col gap-1 text-apoyo">
            {pedido.lineas.map((l) => (
              <li key={l.productoId} className="flex justify-between gap-3">
                <span>
                  {l.nombre} <span className="text-debil">· {formatoCantidad(l.cantidad, l.unidad)}</span>
                </span>
                <span className="shrink-0">{formatoPrecio(l.precio * l.cantidad)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3 text-debil">
              <span>Envío</span>
              <span>{formatoPrecio(pedido.costoEnvio)}</span>
            </li>
          </ul>
          <p className="flex items-baseline justify-between gap-3 border-t border-trazo-debil pt-2">
            <span className="font-medium">{vigente ? 'Total a pagar al recibir' : 'Total'}</span>
            <span className="font-titulo text-h4 font-bold">{formatoPrecio(totalPedido(pedido))}</span>
          </p>
        </div>
      </div>

      {puedeCancelar(pedido.estado) && (
        <div className="flex flex-col items-start gap-3 border-t border-trazo-debil pt-4">
          {confirmar ? (
            <div role="group" aria-label="Confirmar cancelación" className="flex flex-col gap-3">
              <p>¿Cancelar el pedido #{pedido.numero}? La finca aún no lo ha empezado a preparar.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="boton boton-primario" disabled={enviando} onClick={cancelar}>
                  {enviando ? 'Cancelando…' : 'Sí, cancelar pedido'}
                </button>
                <button type="button" className="boton boton-contorno" disabled={enviando} onClick={() => setConfirmar(false)}>
                  No, mantenerlo
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className="boton boton-contorno" onClick={() => setConfirmar(true)}>
                Cancelar pedido
              </button>
              <p className="text-apoyo text-debil">Puedes cancelarlo hasta que la finca empiece a prepararlo.</p>
            </>
          )}
          {error && <MensajeError>{error}</MensajeError>}
        </div>
      )}
    </article>
  );
}

function Lista({ id, titulo, pedidos, usuarioId }: { id: string; titulo: string; pedidos: Pedido[]; usuarioId: string }) {
  if (pedidos.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="titulo-seccion">
        {titulo} <span className="font-cuerpo text-cuerpo font-normal text-debil">({pedidos.length})</span>
      </h2>
      <div className="flex flex-col gap-4">
        {pedidos.map((p) => (
          <TarjetaPedido key={p.id} pedido={p} usuarioId={usuarioId} />
        ))}
      </div>
    </section>
  );
}

const enLista = new Intl.ListFormat('es', { type: 'conjunction' });

const VENTAJAS = [
  { Icono: Truck, texto: 'Sigue cada pedido desde la finca hasta tu puerta.' },
  { Icono: CalendarDays, texto: 'Consulta la fecha y el horario de entrega.' },
  { Icono: Ban, texto: 'Cancela mientras la finca aún no lo prepara.' },
];

/** Lo que ve en Pedidos quien no ha ingresado: lo lleva a Mi cuenta y lo devuelve aquí. */
export function PedidosSinSesion() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <title>Compras y pedidos | CampoDirecto</title>
      <div>
        <h1 className="text-h3 font-bold md:text-h1">Compras y pedidos</h1>
        <p className="mt-1 text-debil">Sigue cada pedido desde la finca hasta tu puerta.</p>
      </div>

      <section
        aria-labelledby="sin-sesion"
        className="grid animate-entrar gap-6 rounded-3xl border border-trazo-debil bg-relleno p-6 shadow-suave md:grid-cols-[auto_1fr] md:gap-8 md:p-10"
      >
        <span className="grid size-16 place-items-center rounded-full bg-verde-claro text-profundo md:size-20">
          <UserRound aria-hidden="true" className="size-8 md:size-10" />
        </span>
        <div className="flex flex-col gap-5">
          <div>
            <h2 id="sin-sesion" className="text-h4 font-semibold md:text-h3">
              Ingresa a tu cuenta para ver tus pedidos
            </h2>
            <p className="mt-1 text-debil">Tus compras quedan guardadas en tu cuenta de CampoDirecto.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {VENTAJAS.map(({ Icono, texto }) => (
              <li key={texto} className="flex items-center gap-3">
                <Icono aria-hidden="true" className="size-5 shrink-0 text-marca" />
                {texto}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link to="/ingresar?volver=%2Fpedidos" className="boton boton-primario boton-grande">
              Ir a Mi cuenta
            </Link>
            <Link to="/registro?volver=%2Fpedidos" className="boton boton-contorno boton-grande">
              Crear cuenta
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function Pedidos({ perfil }: { perfil: Perfil }) {
  const pedidos = useMisPedidos(perfil.id);
  const { state } = useLocation();
  const creados = (state as { creados?: number[] } | null)?.creados ?? [];

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <title>Compras y pedidos | CampoDirecto</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h3 font-bold md:text-h1">Compras y pedidos</h1>
          <p className="mt-1 text-debil">Sigue cada pedido desde la finca hasta tu puerta.</p>
        </div>
        <Link to="/productos" className="boton boton-contorno">
          Seguir comprando
        </Link>
      </div>

      {creados.length > 0 && (
        <div className="rounded-2xl bg-verde-claro p-4 md:p-5">
          <MensajeExito>
            {creados.length === 1
              ? `¡Listo! Recibimos tu pedido #${creados[0]}.`
              : `¡Listo! Recibimos tus ${creados.length} pedidos: ${enLista.format(creados.map((n) => `#${n}`))}. Cada finca lleva el suyo por separado.`}{' '}
            Pagas al recibir.
          </MensajeExito>
        </div>
      )}

      {pedidos.isPending && <Cargando texto="Cargando tus pedidos" tarjetas={false} />}
      {pedidos.isError && <Fallo alReintentar={() => void pedidos.refetch()} />}
      {pedidos.data?.length === 0 && (
        <Vacio titulo="Aún no tienes pedidos.">
          <p>Cuando confirmes una compra, aquí verás en qué va cada pedido.</p>
          <Link to="/productos" className="boton boton-primario">
            Ver productos
          </Link>
        </Vacio>
      )}
      {pedidos.data && pedidos.data.length > 0 && (
        <>
          <Lista id="en-curso" titulo="En curso" pedidos={separarPedidos(pedidos.data).abiertos} usuarioId={perfil.id} />
          <Lista id="historial" titulo="Historial" pedidos={separarPedidos(pedidos.data).cerrados} usuarioId={perfil.id} />
        </>
      )}
    </div>
  );
}
