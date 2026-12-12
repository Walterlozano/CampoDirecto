import { useQueryClient } from '@tanstack/react-query';
import { Banknote, MapPin, Truck } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Cargando, Fallo, MensajeError, Vacio } from '../componentes/Estados.tsx';
import { useDirecciones, useProductos, useZonas } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import { resumirCarrito } from '../dominio/carrito.ts';
import type { Perfil } from '../dominio/cuentas.ts';
import { formatoCantidad, formatoHora, formatoPrecio } from '../dominio/formato.ts';
import { fechasDeEntrega, formatoFecha } from '../dominio/pedidos.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useEnvio } from '../componentes/Formulario.tsx';

const diaCorto = new Intl.DateTimeFormat('es-CO', { weekday: 'short' });
const numeroDia = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' });
const partes = (fecha: string) => {
  const [a = 0, m = 1, d = 1] = fecha.split('-').map(Number);
  const dia = new Date(a, m - 1, d);
  return { semana: diaCorto.format(dia).replace('.', ''), fecha: numeroDia.format(dia).replace('.', '') };
};

/** Opción de un grupo de radios con aspecto de tarjeta: el borde marca la elegida. */
function Opcion({
  name,
  value,
  checked,
  onChange,
  children,
  compacta = false,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange(): void;
  children: ReactNode;
  /** Radio arriba y texto centrado debajo, para opciones angostas como los días. */
  compacta?: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer rounded-xl border border-trazo-fuerte bg-fondo transition-colors hover:border-marca has-checked:border-2 has-checked:border-marca has-checked:bg-verde-claro has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-profundo ${compacta ? 'flex-col items-center gap-1.5 p-3 text-center' : 'items-start gap-3 p-4'}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="mt-0.5 size-5 shrink-0 accent-marca focus-visible:outline-none" />
      <span className={compacta ? 'whitespace-nowrap' : 'min-w-0 flex-1'}>{children}</span>
    </label>
  );
}

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: ReactNode }) {
  return (
    <fieldset className="tarjeta flex min-w-0 flex-col gap-4 p-5 md:p-6">
      <legend className="float-left flex w-full items-center gap-3 font-titulo text-h4 font-medium">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-marca text-cuerpo text-fondo">
          {numero}
        </span>
        {titulo}
      </legend>
      {children}
    </fieldset>
  );
}

export function Finalizar({ perfil }: { perfil: Perfil }) {
  const { lineas, quitar } = useCarrito();
  const productos = useProductos();
  const zonas = useZonas();
  const direcciones = useDirecciones(perfil.id);
  const consultas = useQueryClient();
  const navegar = useNavigate();
  const fechas = useMemo(() => fechasDeEntrega(new Date()), []);
  const [direccionId, setDireccionId] = useState<string | null>(null);
  const [fecha, setFecha] = useState(fechas[0] ?? '');
  const [hora, setHora] = useState<string | null>(null);
  const { enviando, error, enviar } = useEnvio();

  const titulo = (
    <>
      <title>Finalizar compra | CampoDirecto</title>
      <h1 className="text-h3 font-bold md:text-h1">Finalizar compra</h1>
    </>
  );
  const marco = (contenido: ReactNode) => (
    <div className="flex flex-col gap-5">
      {titulo}
      {contenido}
    </div>
  );

  if (lineas.length === 0)
    return marco(
      <Vacio titulo="Tu carrito está vacío.">
        <Link to="/productos" className="boton boton-primario">
          Ver productos
        </Link>
      </Vacio>,
    );
  const consultasPendientes = [productos, zonas, direcciones];
  if (consultasPendientes.some((c) => c.isPending)) return marco(<Cargando texto="Preparando tu pedido" tarjetas={false} />);
  const fallida = consultasPendientes.find((c) => c.isError);
  if (fallida || !productos.data || !zonas.data || !direcciones.data)
    return marco(<Fallo alReintentar={() => void fallida?.refetch()} />);

  const { grupos, noDisponibles } = resumirCarrito(lineas, productos.data);
  if (noDisponibles.length > 0 || grupos.some((g) => g.lineas.some((l) => l.excede)))
    return marco(
      <Vacio titulo="Revisa tu carrito antes de continuar.">
        <p>Algunos productos cambiaron de disponibilidad desde que los agregaste.</p>
        <Link to="/carrito" className="boton boton-primario">
          Volver al carrito
        </Link>
      </Vacio>,
    );

  const entregaDe = (municipioId: string) => zonas.data.find((z) => z.id === municipioId)?.entrega ?? null;
  const cubiertas = direcciones.data.filter((d) => entregaDe(d.municipio.id));
  const destino = cubiertas.find((d) => d.id === direccionId) ?? cubiertas[0];
  const entrega = destino ? entregaDe(destino.municipio.id) : null;
  const ventana = entrega?.ventanas.find((v) => v.inicio === hora) ?? entrega?.ventanas[0];
  const envio = entrega?.costoEnvio ?? 0;
  const total = grupos.reduce((s, g) => s + g.subtotal + envio, 0);
  const listo = Boolean(destino && ventana && fecha);

  function alConfirmar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!destino || !ventana) return;
    const pedidas = grupos.flatMap((g) => g.lineas.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })));
    void enviar(async () => {
      const { pedidos } = await obtenerServicios();
      try {
        const creados = await pedidos.crear({ direccionId: destino.id, fecha, horaInicio: ventana.inicio, lineas: pedidas });
        await consultas.invalidateQueries({ queryKey: ['privado', perfil.id, 'pedidos'] });
        await navegar('/pedidos', { state: { creados: creados.map((c) => c.numero) } });
        quitar(pedidas.map((l) => l.productoId));
      } finally {
        // Con o sin pedido, el inventario cambió: el catálogo y el carrito deben mostrar lo que queda.
        void consultas.invalidateQueries({ queryKey: ['productos'] });
      }
    });
  }

  return marco(
    <form onSubmit={alConfirmar} className="grid items-start gap-5 lg:grid-cols-[1fr_24rem] lg:gap-8">
      <div className="flex flex-col gap-5">
        <Paso numero={1} titulo="¿Dónde lo entregamos?">
          {cubiertas.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p>
                {direcciones.data.length === 0
                  ? 'Aún no tienes direcciones guardadas.'
                  : 'Ninguna de tus direcciones está en un municipio con entrega.'}
              </p>
              <Link to="/cuenta" className="boton boton-contorno">
                Agregar una dirección
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {cubiertas.map((d) => (
                <Opcion
                  key={d.id}
                  name="direccion"
                  value={d.id}
                  checked={d.id === destino?.id}
                  onChange={() => {
                    setDireccionId(d.id);
                    setHora(null);
                  }}
                >
                  <span className="block font-medium wrap-anywhere">{d.direccion}</span>
                  <span className="block text-apoyo text-debil">
                    {d.municipio.nombre}
                    {d.indicaciones && ` · ${d.indicaciones}`}
                  </span>
                </Opcion>
              ))}
              <Link to="/cuenta" className="enlace inline-flex min-h-11 items-center self-start">
                Agregar otra dirección
              </Link>
            </div>
          )}
        </Paso>

        <Paso numero={2} titulo="¿Cuándo?">
          <div className="flex flex-col gap-2">
            <p id="dias" className="font-medium">
              Día
            </p>
            <div role="radiogroup" aria-labelledby="dias" className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7 amplio:grid-cols-2 sm:amplio:grid-cols-3">
              {fechas.map((f) => {
                const { semana, fecha: dia } = partes(f);
                return (
                  <Opcion key={f} name="fecha" value={f} checked={f === fecha} onChange={() => setFecha(f)} compacta>
                    <span className="block text-apoyo text-debil capitalize">{semana}</span>
                    <span className="sr-only">{formatoFecha(f)}</span>
                    <span aria-hidden="true" className="block font-medium">
                      {dia}
                    </span>
                  </Opcion>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p id="horarios" className="font-medium">
              Horario
            </p>
            {entrega ? (
              <div role="radiogroup" aria-labelledby="horarios" className="grid gap-2 sm:grid-cols-2">
                {entrega.ventanas.map((v) => (
                  <Opcion key={v.inicio} name="hora" value={v.inicio} checked={v.inicio === ventana?.inicio} onChange={() => setHora(v.inicio)}>
                    {formatoHora(v.inicio)} a {formatoHora(v.fin)}
                  </Opcion>
                ))}
              </div>
            ) : (
              <p className="text-debil">Elige primero una dirección con entrega.</p>
            )}
          </div>
        </Paso>

        <Paso numero={3} titulo="Pago">
          <p className="flex gap-3">
            <Banknote aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-marca" />
            <span>
              <span className="block font-medium">Contra entrega</span>
              <span className="block text-debil">
                Pagas a cada finca cuando recibes su pedido, en efectivo o por transferencia. No te pedimos datos de pago.
              </span>
            </span>
          </p>
        </Paso>
      </div>

      <section
        aria-labelledby="resumen"
        className="flex flex-col gap-4 rounded-2xl border border-trazo-debil bg-relleno p-5 lg:sticky lg:top-36"
      >
        <h2 id="resumen" className="text-h4 font-medium">
          {grupos.length === 1 ? 'Tu pedido' : `Tus ${grupos.length} pedidos`}
        </h2>
        {grupos.length > 1 && (
          <p className="text-apoyo text-debil">Cada finca prepara y lleva su pedido por separado, con su propio envío.</p>
        )}
        <ul className="flex flex-col gap-4">
          {grupos.map((g) => (
            <li key={g.finca.id} className="flex flex-col gap-2 rounded-xl bg-fondo p-4">
              <p className="font-medium">{g.finca.nombre}</p>
              <ul className="flex flex-col gap-1 text-apoyo">
                {g.lineas.map(({ producto, cantidad }) => (
                  <li key={producto.id} className="flex justify-between gap-3">
                    <span>
                      {producto.nombre} <span className="text-debil">· {formatoCantidad(cantidad, producto.unidad)}</span>
                    </span>
                    <span className="shrink-0">{formatoPrecio(producto.precio * cantidad)}</span>
                  </li>
                ))}
                <li className="flex justify-between gap-3 text-debil">
                  <span className="flex items-center gap-1">
                    <Truck aria-hidden="true" className="size-4" />
                    Envío
                  </span>
                  <span>{entrega ? formatoPrecio(envio) : '—'}</span>
                </li>
              </ul>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between border-t border-trazo-debil pt-3 font-titulo text-h3 font-semibold">
          <span>Total</span>
          <span>{formatoPrecio(total)}</span>
        </p>
        {destino && ventana && (
          <p className="flex gap-2 text-apoyo">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-marca" />
            <span>
              Llega el <span className="font-medium">{formatoFecha(fecha)}</span>, de {formatoHora(ventana.inicio)} a{' '}
              {formatoHora(ventana.fin)}, a {destino.direccion} ({destino.municipio.nombre}).
            </span>
          </p>
        )}
        {error && (
          <div className="flex flex-col items-start gap-2">
            <MensajeError>{error}</MensajeError>
            <Link to="/carrito" className="enlace">
              Revisar mi carrito
            </Link>
          </div>
        )}
        <button type="submit" className="boton boton-primario boton-grande" disabled={!listo || enviando}>
          {enviando ? 'Enviando pedido…' : grupos.length === 1 ? 'Confirmar pedido' : `Confirmar ${grupos.length} pedidos`}
        </button>
        <Link to="/carrito" className="boton boton-contorno">
          Volver al carrito
        </Link>
      </section>
    </form>,
  );
}
