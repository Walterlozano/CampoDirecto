import { useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  ChartColumn,
  CircleX,
  Clock,
  MapPin,
  Package,
  Phone,
  Repeat,
  ShieldCheck,
  Sprout,
  Truck,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { Cargando, Fallo, MensajeError, Vacio } from '../componentes/Estados.tsx';
import { useEnvio } from '../componentes/Formulario.tsx';
import { useFincasPorRevisar, useMetricas } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import { cuentaPorEstado, indicadores, type EstadoFinca, type FincaPorRevisar, type Metricas } from '../dominio/administracion.ts';
import type { Perfil } from '../dominio/cuentas.ts';
import { formatoPrecio } from '../dominio/formato.ts';
import { ESTADOS_PEDIDO, ETIQUETA_ESTADO } from '../dominio/pedidos.ts';

const ESTADO: Record<EstadoFinca, { texto: string; plural: string; Icono: LucideIcon; clase: string }> = {
  pendiente: { texto: 'Por revisar', plural: 'Por revisar', Icono: Clock, clase: 'bg-ambar-claro text-ambar-oscuro' },
  validada: { texto: 'Validada', plural: 'Validadas', Icono: BadgeCheck, clase: 'bg-verde-claro text-profundo' },
  rechazada: { texto: 'Rechazada', plural: 'Rechazadas', Icono: CircleX, clase: 'bg-relleno text-error' },
};

const FILTROS = ['pendiente', 'validada', 'rechazada', 'todas'] as const;
type Filtro = (typeof FILTROS)[number];

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function Administracion({ perfil }: { perfil: Perfil }) {
  const fincas = useFincasPorRevisar(perfil.id);
  const cuenta = fincas.data ? cuentaPorEstado(fincas.data) : null;
  const [elegido, setFiltro] = useState<Filtro | null>(null);
  // Mientras no se elija, se abren las pendientes si hay; si no, todas.
  const filtro: Filtro = elegido ?? (cuenta && cuenta.pendiente === 0 ? 'todas' : 'pendiente');
  const visibles = fincas.data?.filter((f) => filtro === 'todas' || f.estado === filtro) ?? [];

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <title>Administración | CampoDirecto</title>
      <div className="sobre-verde relative isolate overflow-hidden rounded-3xl bg-marca p-6 text-fondo shadow-alta md:p-10">
        <ShieldCheck aria-hidden="true" className="absolute -right-6 -bottom-8 -z-10 size-48 text-fondo/10 md:size-64" />
        <p className="text-apoyo font-medium text-fondo/80">Panel de administración</p>
        <h1 className="text-h3 font-bold md:text-h1">Métricas y productores</h1>
        <p className="mt-2 max-w-2xl text-fondo/90">
          Sigue cómo va la plataforma y revisa las fincas que se registran. Solo las validadas aparecen en el catálogo
          y pueden recibir pedidos.
        </p>
      </div>

      <SeccionMetricas usuarioId={perfil.id} />

      <h2 className="-mb-2 text-h3 font-semibold md:-mb-4">Fincas</h2>
      {fincas.isPending && <Cargando texto="Cargando las fincas" tarjetas={false} />}
      {fincas.isError && <Fallo alReintentar={() => void fincas.refetch()} />}

      {cuenta && fincas.data && (
        <>
          <section aria-label="Resumen">
            <ul className="grid grid-cols-3 gap-3 md:gap-4">
              {(['pendiente', 'validada', 'rechazada'] as const).map((e) => {
                const { plural: nombre, Icono } = ESTADO[e];
                const resaltar = e === 'pendiente' && cuenta.pendiente > 0;
                return (
                  <li
                    key={e}
                    className={`flex animate-entrar flex-col gap-3 rounded-2xl border p-4 shadow-suave md:p-5 ${resaltar ? 'border-ambar bg-ambar-claro' : 'border-trazo-debil bg-fondo'}`}
                  >
                    <span
                      className={`grid size-10 place-items-center rounded-full ${resaltar ? 'bg-ambar text-fuerte' : 'bg-verde-claro text-profundo'}`}
                    >
                      <Icono aria-hidden="true" className="size-5" />
                    </span>
                    <span>
                      <span className="block font-titulo text-h3 font-bold">{cuenta[e]}</span>
                      <span className="block text-apoyo text-debil">{nombre}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="flex flex-col gap-4">
            <div role="group" aria-label="Mostrar fincas" className="flex flex-wrap gap-2">
              {FILTROS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filtro === f}
                  onClick={() => setFiltro(f)}
                  className="chip aria-pressed:border-marca aria-pressed:bg-marca aria-pressed:text-fondo"
                >
                  {f === 'todas' ? 'Todas' : ESTADO[f].plural}
                  <span className="text-etiqueta opacity-80">{f === 'todas' ? fincas.data.length : cuenta[f]}</span>
                </button>
              ))}
            </div>

            {visibles.length === 0 ? (
              <Vacio titulo={filtro === 'pendiente' ? 'No hay fincas por revisar.' : 'No hay fincas en esta lista.'}>
                {filtro === 'pendiente' && <p>Cuando un productor se registre, su finca aparecerá aquí.</p>}
              </Vacio>
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {visibles.map((f) => (
                  <li key={f.id}>
                    <TarjetaFinca finca={f} usuarioId={perfil.id} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const porcentaje = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 });
const enPorcentaje = (valor: number | null) => (valor === null ? 'Sin datos' : porcentaje.format(valor));

function SeccionMetricas({ usuarioId }: { usuarioId: string }) {
  const metricas = useMetricas(usuarioId);
  return (
    <section aria-labelledby="titulo-metricas" className="flex flex-col gap-4">
      <div>
        <h2 id="titulo-metricas" className="flex items-center gap-2 text-h3 font-semibold">
          <ChartColumn aria-hidden="true" className="size-6 text-marca" />
          Métricas de la plataforma
        </h2>
        <p className="text-debil">Cifras agregadas de toda la plataforma, sin datos personales.</p>
      </div>
      {metricas.isPending && <Cargando texto="Calculando las métricas" tarjetas={false} />}
      {metricas.isError && <Fallo alReintentar={() => void metricas.refetch()} />}
      {metricas.data && <Cifras m={metricas.data} />}
    </section>
  );
}

function Cifras({ m }: { m: Metricas }) {
  const { tasaEntrega, recompra, ticketPromedio } = indicadores(m);
  const exito: { Icono: LucideIcon; nombre: string; valor: string; detalle: string }[] = [
    {
      Icono: Truck,
      nombre: 'Tasa de entrega',
      valor: enPorcentaje(tasaEntrega),
      detalle: 'Pedidos entregados entre los que ya terminaron',
    },
    {
      Icono: Repeat,
      nombre: 'Compradores que repiten',
      valor: enPorcentaje(recompra),
      detalle: `${m.compradoresQueRepiten} de ${m.compradoresConPedido} con dos o más pedidos`,
    },
    {
      Icono: Wallet,
      nombre: 'Ventas entregadas',
      valor: formatoPrecio(m.ventasEntregadas),
      detalle: ticketPromedio === null ? 'Aún sin pedidos entregados' : `Pedido promedio: ${formatoPrecio(ticketPromedio)}`,
    },
  ];
  const actividad: { Icono: LucideIcon; nombre: string; valor: number; detalle: string }[] = [
    { Icono: Package, nombre: 'Pedidos', valor: m.pedidos, detalle: `${m.ultimos7} en los últimos 7 días` },
    { Icono: Users, nombre: 'Compradores', valor: m.compradores, detalle: `${m.compradoresConPedido} ya compraron` },
    { Icono: Sprout, nombre: 'Productores', valor: m.productores, detalle: 'Cuentas de productor' },
    {
      Icono: BadgeCheck,
      nombre: 'Productos publicados',
      valor: m.publicados,
      detalle: m.agotados ? `${m.agotados} ${m.agotados === 1 ? 'agotado' : 'agotados'}` : 'Ninguno agotado',
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Indicadores de éxito" className="grid gap-3 md:grid-cols-3 md:gap-4">
        {exito.map(({ Icono, nombre, valor, detalle }) => (
          <li key={nombre} className="flex animate-entrar gap-4 rounded-2xl border border-trazo-debil bg-verde-claro p-4 shadow-suave md:p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-marca text-fondo">
              <Icono aria-hidden="true" className="size-5" />
            </span>
            <span>
              <span className="block text-apoyo font-medium text-profundo">{nombre}</span>
              <span className="block font-titulo text-h3 font-bold">{valor}</span>
              <span className="block text-apoyo text-debil">{detalle}</span>
            </span>
          </li>
        ))}
      </ul>
      <ul aria-label="Actividad" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {actividad.map(({ Icono, nombre, valor, detalle }) => (
          <li key={nombre} className="flex animate-entrar flex-col gap-2 rounded-2xl border border-trazo-debil bg-fondo p-4 shadow-suave md:p-5">
            <Icono aria-hidden="true" className="size-5 text-marca" />
            <span className="font-titulo text-h3 font-bold">{valor}</span>
            <span>
              <span className="block font-medium">{nombre}</span>
              <span className="block text-apoyo text-debil">{detalle}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="rounded-2xl border border-trazo-debil bg-fondo p-4 md:p-5">
        <h3 className="font-medium">Pedidos por estado</h3>
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-apoyo">
          {ESTADOS_PEDIDO.map((e) => (
            <li key={e}>
              {ETIQUETA_ESTADO[e]}: <span className="font-semibold">{m.porEstado[e]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function TarjetaFinca({ finca, usuarioId }: { finca: FincaPorRevisar; usuarioId: string }) {
  const consultas = useQueryClient();
  const { enviando, error, enviar } = useEnvio();
  const [confirmar, setConfirmar] = useState(false);
  const id = useId();
  const { texto, Icono, clase } = ESTADO[finca.estado];

  const revisar = (estado: 'validada' | 'rechazada') =>
    void enviar(async () => {
      try {
        await (await obtenerServicios()).administracion.revisarFinca(finca.id, estado);
        setConfirmar(false);
      } finally {
        // La finca entra o sale del catálogo público.
        await Promise.all([
          consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'fincas-por-revisar'] }),
          consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'metricas'] }),
          consultas.invalidateQueries({ queryKey: ['fincas'] }),
          consultas.invalidateQueries({ queryKey: ['productos'] }),
        ]);
      }
    });

  const datos: { Icono: LucideIcon; texto: string }[] = [
    { Icono: MapPin, texto: `${finca.municipio.nombre}, Valle del Cauca` },
    { Icono: UserRound, texto: finca.productor ?? 'Sin cuenta de productor asociada' },
    ...(finca.telefono ? [{ Icono: Phone, texto: finca.telefono }] : []),
    { Icono: Sprout, texto: plural(finca.productos, 'producto', 'productos') },
  ];

  return (
    <article
      aria-labelledby={`${id}-titulo`}
      className={`tarjeta flex h-full animate-entrar flex-col gap-4 p-5 shadow-suave md:p-6 ${finca.estado === 'pendiente' ? 'border-ambar ring-1 ring-ambar/40' : ''}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${id}-titulo`} className="font-titulo text-h4 font-semibold">
            {finca.nombre}
          </h2>
          {finca.creadoEn && (
            <p className="text-apoyo text-debil">
              Se registró el {new Date(finca.creadoEn).toLocaleDateString('es-CO', { dateStyle: 'long' })}
            </p>
          )}
        </div>
        <p className={`insignia text-apoyo ${clase}`}>
          <Icono aria-hidden="true" className="size-4 shrink-0" />
          {texto}
        </p>
      </header>

      <ul className="flex flex-col gap-1.5">
        {datos.map(({ Icono: I, texto: t }) => (
          <li key={t} className="flex gap-2">
            <I aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
            <span className="wrap-anywhere">{t}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 border-t border-trazo-debil pt-4">
        {confirmar ? (
          <div className="flex animate-entrar flex-col gap-3">
            <p className="font-medium">
              {finca.estado === 'validada'
                ? '¿Retirar la validación? Sus productos dejarán de verse en el catálogo.'
                : '¿Rechazar esta finca? No podrá publicar productos.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="boton border-error bg-error text-fondo hover:opacity-90"
                disabled={enviando}
                onClick={() => revisar('rechazada')}
              >
                {enviando ? 'Guardando…' : finca.estado === 'validada' ? 'Sí, retirar validación' : 'Sí, rechazar'}
              </button>
              <button type="button" className="boton boton-contorno" disabled={enviando} onClick={() => setConfirmar(false)}>
                Volver
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {finca.estado !== 'validada' && (
              <button type="button" className="boton boton-primario" disabled={enviando} onClick={() => revisar('validada')}>
                <BadgeCheck aria-hidden="true" className="size-5" />
                {enviando ? 'Guardando…' : 'Validar finca'}
              </button>
            )}
            {finca.estado !== 'rechazada' && (
              <button type="button" className="boton boton-contorno text-error" disabled={enviando} onClick={() => setConfirmar(true)}>
                {finca.estado === 'validada' ? 'Retirar validación' : 'Rechazar'}
              </button>
            )}
          </div>
        )}
        {error && <MensajeError>{error}</MensajeError>}
      </div>
    </article>
  );
}
