import { Banknote, Trash2, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Cantidad } from '../componentes/Cantidad.tsx';
import { Cargando, Fallo, Vacio } from '../componentes/Estados.tsx';
import { ImagenProducto } from '../componentes/ImagenProducto.tsx';
import { useProductos } from '../datos/consultas.ts';
import { resumirCarrito } from '../dominio/carrito.ts';
import { formatoCantidad, formatoPrecio } from '../dominio/formato.ts';
import { puedeComprar } from '../dominio/menu.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useSesion } from '../estado/sesion.tsx';

export function Carrito() {
  const { rol } = useSesion();
  return (
    <div className="flex flex-col gap-5">
      <title>Carrito | CampoDirecto</title>
      <h1 className="text-h3 font-bold md:text-h1">Carrito</h1>
      {puedeComprar(rol) ? <Contenido /> : <Vacio titulo="El carrito es solo para compradores." />}
    </div>
  );
}

function Contenido() {
  const { lineas, ponerCantidad, quitar } = useCarrito();
  const { perfil, estado } = useSesion();
  const productos = useProductos();

  if (lineas.length === 0)
    return (
      <Vacio titulo="Tu carrito está vacío.">
        <p>Explora la cosecha de hoy y agrega lo que necesites.</p>
        <Link to="/productos" className="boton boton-primario">
          Ver productos
        </Link>
      </Vacio>
    );
  if (productos.isPending) return <Cargando texto="Cargando carrito" />;
  if (productos.isError) return <Fallo alReintentar={() => void productos.refetch()} />;

  const { grupos, noDisponibles, total } = resumirCarrito(lineas, productos.data);
  const bloqueado = noDisponibles.length > 0 || grupos.some((g) => g.lineas.some((l) => l.excede));

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem] lg:gap-8">
      <div className="flex flex-col gap-5">
        {noDisponibles.length > 0 && (
          <div className="tarjeta flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="flex gap-2 text-error">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              {noDisponibles.length === 1
                ? 'Un producto de tu carrito ya no está publicado.'
                : `${noDisponibles.length} productos de tu carrito ya no están publicados.`}
            </p>
            <button type="button" className="boton boton-contorno" onClick={() => quitar(noDisponibles)}>
              Quitar
            </button>
          </div>
        )}

        {grupos.map((g) => (
          <section key={g.finca.id} aria-labelledby={`finca-${g.finca.id}`} className="tarjeta p-4 md:p-6">
            <h2 id={`finca-${g.finca.id}`} className="text-h4 font-medium">
              {g.finca.nombre}
            </h2>
            <ul className="divide-y divide-trazo-debil">
              {g.lineas.map(({ producto, cantidad, excede }) => (
                <li key={producto.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                  <ImagenProducto producto={producto} className="size-20 shrink-0 rounded-xl" />
                  <div className="min-w-32 flex-1">
                    <Link to={`/productos/${producto.slug}`} className="enlace">
                      {producto.nombre}
                    </Link>
                    <p className="text-apoyo text-debil">
                      {formatoPrecio(producto.precio)} / {producto.unidad}
                    </p>
                    <p className="font-titulo font-semibold">{formatoPrecio(producto.precio * cantidad)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cantidad producto={producto} valor={cantidad} alCambiar={(n) => ponerCantidad(producto, n)} />
                    <button
                      type="button"
                      className="grid size-11 place-items-center rounded-full text-marca hover:bg-verde-claro"
                      aria-label={`Quitar ${producto.nombre}`}
                      onClick={() => quitar([producto.id])}
                    >
                      <Trash2 aria-hidden="true" className="size-5" />
                    </button>
                  </div>
                  {excede && (
                    <p className="flex w-full gap-2 text-error">
                      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                      {producto.disponible >= 1
                        ? `Solo quedan ${formatoCantidad(Math.floor(producto.disponible), producto.unidad)}. Ajusta la cantidad.`
                        : 'Este producto se agotó. Quítalo para continuar.'}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <p className="flex justify-between border-t border-trazo-debil pt-3 font-medium">
              <span>Subtotal</span>
              <span>{formatoPrecio(g.subtotal)}</span>
            </p>
          </section>
        ))}
      </div>

      <section
        aria-labelledby="resumen"
        className="flex flex-col gap-3 rounded-2xl border border-trazo-debil bg-relleno p-5 lg:sticky lg:top-36"
      >
        <h2 id="resumen" className="text-h4 font-medium">
          Resumen
        </h2>
        <p className="flex items-baseline justify-between font-titulo text-h3 font-semibold">
          <span>Total</span>
          <span>{formatoPrecio(total)}</span>
        </p>
        <p className="text-apoyo text-debil">
          El envío de tu zona se suma a cada pedido al finalizar.
          {grupos.length > 1 && ` Se creará un pedido por cada finca (${grupos.length} en total).`}
        </p>
        <p className="flex gap-2 text-apoyo">
          <Banknote aria-hidden="true" className="size-5 shrink-0 text-marca" />
          Pagas al recibir, en efectivo o transferencia.
        </p>
        <Link to="/ayuda/entregas" className="enlace inline-flex min-h-11 items-center">
          Ver cobertura de entregas
        </Link>
        {perfil?.rol === 'comprador' &&
          (bloqueado ? (
            <>
              <button type="button" className="boton boton-primario boton-grande" disabled aria-describedby="por-que">
                Finalizar compra
              </button>
              <p id="por-que" className="text-apoyo text-error">
                Ajusta los productos marcados para continuar.
              </p>
            </>
          ) : (
            <Link to="/carrito/finalizar" className="boton boton-primario boton-grande">
              Finalizar compra
            </Link>
          ))}
        {estado === 'lista' && !perfil && (
          <Link to="/ingresar?volver=/carrito" className="boton boton-primario boton-grande">
            Ingresar o crear cuenta
          </Link>
        )}
        <Link to="/productos" className="boton boton-contorno">
          Seguir comprando
        </Link>
      </section>
    </div>
  );
}
