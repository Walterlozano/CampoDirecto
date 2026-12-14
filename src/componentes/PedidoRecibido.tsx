import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, MapPin, Truck, XCircle } from 'lucide-react';
import { useId, useState } from 'react';
import { obtenerServicios } from '../datos/repositorio.ts';
import { ACCION_AVANZAR, LIMITES_PRODUCTO, puedeRechazar, revisarMotivo, siguienteEstado } from '../dominio/finca.ts';
import { formatoCantidad, formatoHora, formatoPrecio } from '../dominio/formato.ts';
import { ETIQUETA_ESTADO, formatoFecha, totalPedido, type Pedido } from '../dominio/pedidos.ts';
import { creadoEl, ESTILO_ESTADO, Seguimiento } from '../paginas/Pedidos.tsx';
import { MensajeError } from './Estados.tsx';
import { useEnvio } from './Formulario.tsx';

type Modo = 'normal' | 'enviar' | 'rechazar';

/** Un pedido visto desde la finca: qué preparar, a dónde llevarlo y el botón del siguiente paso. */
export function PedidoRecibido({ pedido, usuarioId }: { pedido: Pedido; usuarioId: string }) {
  const consultas = useQueryClient();
  const { enviando, error, enviar } = useEnvio();
  const [modo, setModo] = useState<Modo>('normal');
  const [aviso, setAviso] = useState('');
  const id = useId();
  const { clase, Icono } = ESTILO_ESTADO[pedido.estado];
  const siguiente = siguienteEstado(pedido.estado);
  const accion = ACCION_AVANZAR[pedido.estado];

  const refrescar = () =>
    Promise.all([
      consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'pedidos-recibidos'] }),
      consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'mis-productos'] }),
      consultas.invalidateQueries({ queryKey: ['productos'] }),
    ]);

  const avanzar = (conductor?: string) =>
    void enviar(async () => {
      try {
        await (await obtenerServicios()).finca.avanzarPedido(pedido.id, conductor);
        setModo('normal');
      } finally {
        await refrescar();
      }
    });

  const rechazar = (motivo: string) => {
    const problema = revisarMotivo(motivo);
    if (problema) return setAviso(problema);
    setAviso('');
    void enviar(async () => {
      try {
        await (await obtenerServicios()).finca.rechazarPedido(pedido.id, motivo);
        setModo('normal');
      } finally {
        await refrescar();
      }
    });
  };

  return (
    <article
      aria-labelledby={`${id}-titulo`}
      className={`tarjeta flex animate-entrar flex-col gap-5 p-5 shadow-suave md:p-6 ${pedido.estado === 'recibido' ? 'border-ambar ring-1 ring-ambar/40' : ''}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={`${id}-titulo`} className="font-titulo text-h4 font-semibold">
            Pedido #{pedido.numero}
          </h3>
          <p className="text-apoyo text-debil">Llegó el {creadoEl.format(new Date(pedido.creadoEn))}</p>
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
          <span>Rechazaste este pedido: {pedido.motivoRechazo}</span>
        </p>
      )}
      {pedido.estado === 'cancelado' && <p className="text-debil">El comprador canceló este pedido.</p>}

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
          <h4 className="font-medium">Para preparar</h4>
          <ul className="flex flex-col gap-1 text-apoyo">
            {pedido.lineas.map((l) => (
              <li key={l.productoId} className="flex justify-between gap-3">
                <span>
                  <span className="font-semibold">{formatoCantidad(l.cantidad, l.unidad)}</span> de {l.nombre}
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
            <span className="font-medium">Cobrar al entregar</span>
            <span className="font-titulo text-h4 font-bold">{formatoPrecio(totalPedido(pedido))}</span>
          </p>
        </div>
      </div>

      {siguiente && accion && (
        <div className="flex flex-col gap-3 border-t border-trazo-debil pt-4">
          {modo === 'enviar' && (
            <form
              className="flex animate-entrar flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                avanzar(String(new FormData(e.currentTarget).get('conductor') ?? ''));
              }}
            >
              <div className="flex flex-1 flex-col gap-1">
                <label htmlFor={`${id}-conductor`} className="font-medium">
                  ¿Quién lo lleva? <span className="font-normal text-debil">(opcional)</span>
                </label>
                <input
                  id={`${id}-conductor`}
                  name="conductor"
                  maxLength={LIMITES_PRODUCTO.conductor}
                  autoComplete="off"
                  placeholder="Ej.: Don Jairo, en la moto roja"
                  className="campo"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="boton boton-primario" disabled={enviando}>
                  {enviando ? 'Guardando…' : 'Confirmar envío'}
                </button>
                <button type="button" className="boton boton-contorno" disabled={enviando} onClick={() => setModo('normal')}>
                  Volver
                </button>
              </div>
            </form>
          )}

          {modo === 'rechazar' && (
            <form
              className="flex animate-entrar flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                rechazar(String(new FormData(e.currentTarget).get('motivo') ?? ''));
              }}
            >
              <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-motivo`} className="font-medium">
                  ¿Por qué no puedes atenderlo?
                </label>
                <textarea
                  id={`${id}-motivo`}
                  name="motivo"
                  required
                  rows={3}
                  minLength={LIMITES_PRODUCTO.motivo.min}
                  maxLength={LIMITES_PRODUCTO.motivo.max}
                  aria-describedby={`${id}-motivo-ayuda`}
                  className="campo min-h-24 py-3"
                />
                <p id={`${id}-motivo-ayuda`} className="text-apoyo text-debil">
                  El comprador verá este motivo. Lo que pidió vuelve a tu inventario.
                </p>
              </div>
              {aviso && <MensajeError>{aviso}</MensajeError>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="boton border-error bg-error text-fondo hover:opacity-90" disabled={enviando}>
                  {enviando ? 'Rechazando…' : 'Sí, rechazar pedido'}
                </button>
                <button type="button" className="boton boton-contorno" disabled={enviando} onClick={() => setModo('normal')}>
                  No, volver
                </button>
              </div>
            </form>
          )}

          {modo === 'normal' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="boton boton-primario"
                disabled={enviando}
                onClick={() => (siguiente === 'en_camino' ? setModo('enviar') : avanzar())}
              >
                {enviando ? 'Guardando…' : accion}
                <ArrowRight aria-hidden="true" className="size-5" />
              </button>
              {puedeRechazar(pedido.estado) && (
                <button type="button" className="boton boton-contorno" disabled={enviando} onClick={() => setModo('rechazar')}>
                  Rechazar
                </button>
              )}
            </div>
          )}
          {error && <MensajeError>{error}</MensajeError>}
        </div>
      )}
    </article>
  );
}
