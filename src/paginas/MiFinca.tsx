import { useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  CircleX,
  Clock,
  Inbox,
  MapPin,
  PackageOpen,
  Pencil,
  Plus,
  Sprout,
  TrendingUp,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { EditorProducto } from '../componentes/EditorProducto.tsx';
import { Cargando, Fallo, MensajeError, Vacio } from '../componentes/Estados.tsx';
import { useEnvio } from '../componentes/Formulario.tsx';
import { ImagenProducto } from '../componentes/ImagenProducto.tsx';
import { PedidoRecibido } from '../componentes/PedidoRecibido.tsx';
import { useMiFinca, useMisProductos, usePedidosRecibidos } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import type { MiFinca as Datos, Perfil } from '../dominio/cuentas.ts';
import { resumenFinca, type ProductoPropio, type Unidad } from '../dominio/finca.ts';
import { formatoCantidad, formatoPrecio } from '../dominio/formato.ts';
import type { Pedido } from '../dominio/pedidos.ts';
import { ETIQUETA_CATEGORIA } from '../dominio/tipos.ts';

const ESTADO: Record<Datos['estado'], { texto: string; detalle: string; Icono: typeof Clock; clase: string }> = {
  pendiente: {
    texto: 'Solicitud en revisión',
    detalle: 'Cuando validemos tu finca podrás publicar productos y recibir pedidos aquí.',
    Icono: Clock,
    clase: 'bg-ambar-claro text-ambar-oscuro',
  },
  validada: {
    texto: 'Cuenta validada',
    detalle: 'Tu finca ya es visible para los compradores.',
    Icono: BadgeCheck,
    clase: 'bg-verde-claro text-profundo',
  },
  rechazada: {
    texto: 'Solicitud no aprobada',
    detalle: 'Tu finca no es visible para los compradores. Escríbenos desde Ayuda si crees que es un error.',
    Icono: CircleX,
    clase: 'bg-fondo text-error',
  },
};

const PESTANAS = [
  { id: 'pedidos', nombre: 'Pedidos', Icono: Inbox },
  { id: 'productos', nombre: 'Mis productos', Icono: Sprout },
] as const;
type Pestana = (typeof PESTANAS)[number]['id'];

const FILTROS = [
  { id: 'atender', nombre: 'Por atender', incluye: (p: Pedido) => p.estado === 'recibido' },
  { id: 'curso', nombre: 'En curso', incluye: (p: Pedido) => p.estado === 'preparando' || p.estado === 'en_camino' },
  { id: 'terminados', nombre: 'Terminados', incluye: (p: Pedido) => ['entregado', 'rechazado', 'cancelado'].includes(p.estado) },
] as const;
type Filtro = (typeof FILTROS)[number]['id'];

export function MiFinca({ perfil }: { perfil: Perfil }) {
  const finca = useMiFinca(perfil.id);
  const estado = finca.data && ESTADO[finca.data.estado];
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <title>Mi finca | CampoDirecto</title>
      <div className="sobre-verde relative isolate overflow-hidden rounded-3xl bg-marca p-6 text-fondo shadow-alta md:p-10">
        <Sprout aria-hidden="true" className="absolute -right-6 -bottom-8 -z-10 size-48 text-fondo/10 md:size-64" />
        <p className="text-apoyo font-medium text-fondo/80">Panel del productor</p>
        <h1 className="text-h3 font-bold md:text-h1">{finca.data?.nombre ?? 'Mi finca'}</h1>
        {finca.data && (
          <p className="mt-1 flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-5 shrink-0" />
            {finca.data.municipio.nombre}, Valle del Cauca
          </p>
        )}
        {estado && (
          <p className={`insignia mt-4 ${estado.clase}`}>
            <estado.Icono aria-hidden="true" className="size-4" />
            {estado.texto}
          </p>
        )}
      </div>

      {finca.isPending && <Cargando texto="Cargando tu finca" tarjetas={false} />}
      {finca.isError && <Fallo alReintentar={() => void finca.refetch()} />}
      {finca.data === null && <Vacio titulo="Tu cuenta aún no tiene una finca asociada." />}
      {finca.data && finca.data.estado !== 'validada' && estado && (
        <Vacio titulo={estado.texto}>
          <p>{estado.detalle}</p>
        </Vacio>
      )}
      {finca.data?.estado === 'validada' && <Panel perfil={perfil} />}
    </div>
  );
}

function Panel({ perfil }: { perfil: Perfil }) {
  const pedidos = usePedidosRecibidos(perfil.id);
  const productos = useMisProductos(perfil.id);
  const [params, setParams] = useSearchParams();
  const pestana: Pestana = params.get('seccion') === 'productos' ? 'productos' : 'pedidos';
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  const elegir = (id: Pestana) => setParams(id === 'pedidos' ? {} : { seccion: id }, { replace: true });
  // Patrón de pestañas: las flechas cambian de pestaña y mueven el foco.
  function teclas(e: KeyboardEvent, i: number) {
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: PESTANAS.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const j = (destino + PESTANAS.length) % PESTANAS.length;
    const siguiente = PESTANAS[j];
    if (!siguiente) return;
    elegir(siguiente.id);
    botones.current[j]?.focus();
  }

  const resumen = pedidos.data && productos.data ? resumenFinca(pedidos.data, productos.data) : null;
  const cifras: { Icono: LucideIcon; nombre: string; valor: string; resaltar?: boolean }[] = resumen
    ? [
        { Icono: Inbox, nombre: 'Por atender', valor: String(resumen.porAtender), resaltar: resumen.porAtender > 0 },
        { Icono: Truck, nombre: 'En curso', valor: String(resumen.enCurso) },
        { Icono: TrendingUp, nombre: 'Vendido (entregado)', valor: formatoPrecio(resumen.vendido) },
        {
          Icono: Sprout,
          nombre: resumen.agotados
            ? `Publicados · ${resumen.agotados} ${resumen.agotados === 1 ? 'agotado' : 'agotados'}`
            : 'Productos publicados',
          valor: String(resumen.publicados),
        },
      ]
    : [];

  return (
    <>
      <section aria-label="Resumen" className="min-h-28">
        {resumen && (
          <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            {cifras.map(({ Icono, nombre, valor, resaltar }) => (
              <li
                key={nombre}
                className={`flex animate-entrar flex-col gap-3 rounded-2xl border p-4 shadow-suave transition-shadow hover:shadow-alta md:p-5 ${resaltar ? 'border-ambar bg-ambar-claro' : 'border-trazo-debil bg-fondo'}`}
              >
                <span
                  className={`grid size-10 place-items-center rounded-full ${resaltar ? 'bg-ambar text-fuerte' : 'bg-verde-claro text-profundo'}`}
                >
                  <Icono aria-hidden="true" className="size-5" />
                </span>
                <span>
                  <span className="block font-titulo text-h3 font-bold">{valor}</span>
                  <span className="block text-apoyo text-debil">{nombre}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-5">
        <div
          role="tablist"
          aria-label="Secciones del panel"
          className="inline-flex gap-1 self-start rounded-full border border-trazo-debil bg-relleno p-1"
        >
          {PESTANAS.map(({ id, nombre, Icono }, i) => (
            <button
              key={id}
              ref={(b) => {
                botones.current[i] = b;
              }}
              type="button"
              role="tab"
              id={`pestana-${id}`}
              aria-selected={pestana === id}
              aria-controls={`panel-${id}`}
              tabIndex={pestana === id ? 0 : -1}
              onClick={() => elegir(id)}
              onKeyDown={(e) => teclas(e, i)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-medium text-debil transition-[background-color,color,box-shadow] duration-200 hover:text-fuerte aria-selected:bg-fondo aria-selected:text-profundo aria-selected:shadow-suave"
            >
              <Icono aria-hidden="true" className="size-5" />
              {nombre}
              {id === 'pedidos' && resumen && resumen.porAtender > 0 && (
                <span className="grid min-w-6 place-items-center rounded-full bg-ambar px-1.5 text-etiqueta font-bold text-fuerte">
                  {resumen.porAtender}
                  <span className="sr-only"> por atender</span>
                </span>
              )}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`pestana-${pestana}`}>
          {pestana === 'pedidos' ? (
            <>
              {pedidos.isPending && <Cargando texto="Cargando los pedidos" tarjetas={false} />}
              {pedidos.isError && <Fallo alReintentar={() => void pedidos.refetch()} />}
              {pedidos.data && <ListaPedidos pedidos={pedidos.data} usuarioId={perfil.id} />}
            </>
          ) : (
            <>
              {productos.isPending && <Cargando texto="Cargando tus productos" tarjetas={false} />}
              {productos.isError && <Fallo alReintentar={() => void productos.refetch()} />}
              {productos.data && <ListaProductos productos={productos.data} usuarioId={perfil.id} />}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function ListaPedidos({ pedidos, usuarioId }: { pedidos: Pedido[]; usuarioId: string }) {
  const [filtro, setFiltro] = useState<Filtro>('atender');
  const elegido = FILTROS.find((f) => f.id === filtro) ?? FILTROS[0];
  const visibles = pedidos.filter(elegido.incluye);

  if (pedidos.length === 0)
    return (
      <Vacio titulo="Todavía no tienes pedidos.">
        <p>Cuando un comprador pida tus productos, aparecerá aquí con todo lo que necesitas para entregarlo.</p>
      </Vacio>
    );

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Mostrar pedidos" className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={f.id === filtro}
            onClick={() => setFiltro(f.id)}
            className="chip aria-pressed:border-marca aria-pressed:bg-marca aria-pressed:text-fondo"
          >
            {f.nombre}
            <span className="text-etiqueta opacity-80">{pedidos.filter(f.incluye).length}</span>
          </button>
        ))}
      </div>
      {visibles.length === 0 ? (
        <Vacio titulo={filtro === 'atender' ? '¡Al día! No hay pedidos nuevos por atender.' : 'No hay pedidos en esta lista.'} />
      ) : (
        <div className="flex flex-col gap-4">
          {visibles.map((p) => (
            <PedidoRecibido key={p.id} pedido={p} usuarioId={usuarioId} />
          ))}
        </div>
      )}
    </div>
  );
}

function ListaProductos({ productos, usuarioId }: { productos: ProductoPropio[]; usuarioId: string }) {
  // null: ninguno abierto; 'nuevo': crear; un id: editar ese producto.
  const [editando, setEditando] = useState<string | null>(null);
  const abierto = productos.find((p) => p.id === editando);

  return (
    <div className="flex flex-col gap-4">
      {editando === null ? (
        <button type="button" className="boton boton-primario self-start" onClick={() => setEditando('nuevo')}>
          <Plus aria-hidden="true" className="size-5" />
          Agregar producto
        </button>
      ) : (
        <EditorProducto
          key={editando}
          producto={abierto}
          usuarioId={usuarioId}
          alTerminar={() => setEditando(null)}
        />
      )}

      {productos.length === 0 ? (
        <Vacio titulo="Aún no tienes productos.">
          <p>Agrega lo que cosechas con su precio y la cantidad disponible.</p>
        </Vacio>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {productos.map((p) => (
            <FilaProducto key={p.id} producto={p} usuarioId={usuarioId} alEditar={() => setEditando(p.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function FilaProducto({
  producto: p,
  usuarioId,
  alEditar,
}: {
  producto: ProductoPropio;
  usuarioId: string;
  alEditar: () => void;
}) {
  const consultas = useQueryClient();
  const { enviando, error, enviar } = useEnvio();
  const agotado = p.disponible < 1;

  const cambiarPublicacion = () =>
    void enviar(async () => {
      const { finca } = await obtenerServicios();
      await finca.guardarProducto(
        {
          nombre: p.nombre,
          descripcion: p.descripcion,
          categoria: p.categoria,
          tipoCultivo: p.tipoCultivo,
          precio: p.precio,
          unidad: p.unidad as Unidad,
          disponible: Math.floor(p.disponible),
          publicado: !p.publicado,
        },
        p.id,
      );
      await Promise.all([
        consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'mis-productos'] }),
        consultas.invalidateQueries({ queryKey: ['productos'] }),
      ]);
    });

  return (
    <li className="tarjeta flex animate-entrar flex-col gap-3 p-4 shadow-suave transition-shadow hover:shadow-alta">
      <div className="flex gap-4">
        <ImagenProducto producto={p} className="size-20 shrink-0 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-titulo font-semibold">{p.nombre}</h3>
            <p className={`insignia ${p.publicado ? 'bg-verde-claro text-profundo' : 'bg-relleno text-debil'}`}>
              {p.publicado ? <BadgeCheck aria-hidden="true" className="size-3.5" /> : <PackageOpen aria-hidden="true" className="size-3.5" />}
              {p.publicado ? 'Publicado' : 'Pausado'}
            </p>
          </div>
          <p className="text-apoyo text-debil">{ETIQUETA_CATEGORIA[p.categoria]}</p>
          <p>
            <span className="font-semibold">{formatoPrecio(p.precio)}</span>
            <span className="text-debil"> / {p.unidad}</span>
          </p>
          <p className={`text-apoyo ${agotado ? 'font-semibold text-error' : 'text-debil'}`}>
            {agotado ? 'Agotado' : `${formatoCantidad(Math.floor(p.disponible), p.unidad)} disponibles`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-trazo-debil pt-3">
        <button type="button" className="boton boton-contorno min-h-11 px-4 text-apoyo" onClick={alEditar}>
          <Pencil aria-hidden="true" className="size-4" />
          Editar<span className="sr-only"> {p.nombre}</span>
        </button>
        <button
          type="button"
          className="boton min-h-11 border-trazo-fuerte bg-fondo px-4 text-apoyo text-fuerte hover:bg-relleno"
          disabled={enviando}
          onClick={cambiarPublicacion}
        >
          {enviando ? 'Guardando…' : p.publicado ? 'Pausar' : 'Publicar'}
          <span className="sr-only"> {p.nombre}</span>
        </button>
      </div>
      {error && <MensajeError>{error}</MensajeError>}
    </li>
  );
}
