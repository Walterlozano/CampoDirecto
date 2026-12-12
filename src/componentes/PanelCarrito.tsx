import { Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useProductos } from '../datos/consultas.ts';
import { resumirCarrito } from '../dominio/carrito.ts';
import { formatoPrecio } from '../dominio/formato.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { Cantidad } from './Cantidad.tsx';
import { Cargando, Fallo } from './Estados.tsx';
import { ImagenProducto } from './ImagenProducto.tsx';

/** Resumen lateral para revisar la compra sin salir de la página. */
export function PanelCarrito() {
  const { panelAbierto, cerrarPanel } = useCarrito();
  const { pathname } = useLocation();
  const dialogo = useRef<HTMLDialogElement>(null);
  const ruta = useRef(pathname);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (panelAbierto && !d.open) d.showModal();
    if (!panelAbierto && d.open) d.close();
  }, [panelAbierto]);

  useEffect(() => {
    if (ruta.current === pathname) return;
    ruta.current = pathname;
    cerrarPanel();
  }, [pathname, cerrarPanel]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="panel-titulo"
      onClose={cerrarPanel}
      onClick={(e) => e.target === e.currentTarget && cerrarPanel()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-fondo text-fuerte open:animate-panel"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-trazo-debil px-4 py-3">
          <h2 id="panel-titulo" className="text-h4 font-semibold">
            Tu carrito
          </h2>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full text-marca hover:bg-verde-claro"
            aria-label="Cerrar carrito"
            onClick={cerrarPanel}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        {panelAbierto && <Contenido alSeguir={cerrarPanel} />}
      </div>
    </dialog>
  );
}

function Contenido({ alSeguir }: { alSeguir(): void }) {
  const { lineas, ponerCantidad, quitar } = useCarrito();
  const productos = useProductos();

  if (lineas.length === 0)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-titulo text-h4 font-medium">Tu carrito está vacío.</p>
        <p className="text-debil">Agrega productos frescos y aparecerán aquí.</p>
        <Link to="/productos" onClick={alSeguir} className="boton boton-primario">
          Ver productos
        </Link>
      </div>
    );
  if (productos.isPending || productos.isError)
    return (
      <div className="p-4">
        {productos.isPending ? (
          <Cargando texto="Cargando carrito" tarjetas={false} />
        ) : (
          <Fallo alReintentar={() => void productos.refetch()} />
        )}
      </div>
    );

  const { grupos, noDisponibles, total } = resumirCarrito(lineas, productos.data);
  return (
    <>
      <div className="flex-1 overflow-y-auto px-4">
        {grupos.map((g) => (
          <section key={g.finca.id} aria-label={g.finca.nombre} className="border-b border-trazo-debil py-4">
            <h3 className="text-apoyo font-medium text-debil">{g.finca.nombre}</h3>
            <ul>
              {g.lineas.map(({ producto, cantidad, excede }) => (
                <li key={producto.id} className="flex gap-3 pt-3">
                  <ImagenProducto producto={producto} className="size-20 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/productos/${producto.slug}`} onClick={alSeguir} className="font-medium hover:underline">
                        {producto.nombre}
                      </Link>
                      <span className="font-titulo font-semibold">{formatoPrecio(producto.precio * cantidad)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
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
                    {excede && <p className="mt-1 text-apoyo text-error">Supera lo disponible: ajústalo.</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {noDisponibles.length > 0 && (
          <p className="py-4 text-error">Hay productos que ya no están publicados. Revísalos en el carrito.</p>
        )}
      </div>
      <div className="border-t border-trazo-debil bg-relleno p-4">
        <p className="flex items-center justify-between font-titulo text-h4 font-semibold">
          <span>Total</span>
          <span>{formatoPrecio(total)}</span>
        </p>
        <p className="text-apoyo text-debil">El envío se suma al finalizar.</p>
        <Link to="/carrito" onClick={alSeguir} className="boton boton-primario boton-grande mt-3 w-full">
          Ver carrito
        </Link>
        <button type="button" onClick={alSeguir} className="enlace mt-1 min-h-11 w-full">
          Seguir comprando
        </button>
      </div>
    </>
  );
}
