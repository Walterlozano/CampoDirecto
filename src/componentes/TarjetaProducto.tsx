import { CircleCheck, CircleX, Leaf, MapPin, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { formatoCantidad, formatoPrecio } from '../dominio/formato.ts';
import { puedeComprar } from '../dominio/menu.ts';
import type { Producto } from '../dominio/tipos.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useIdioma } from '../estado/idioma.tsx';
import { useSesion } from '../estado/sesion.tsx';
import { Cantidad } from './Cantidad.tsx';
import { ImagenProducto } from './ImagenProducto.tsx';

function Disponibilidad({ producto }: { producto: Producto }) {
  const { t } = useIdioma();
  return producto.disponible >= 1 ? (
    <span className="flex items-center gap-1 text-apoyo text-profundo">
      <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
      {t('producto.disponibles', { cantidad: formatoCantidad(producto.disponible, producto.unidad) })}
    </span>
  ) : (
    <span className="flex items-center gap-1 text-apoyo text-debil">
      <CircleX aria-hidden="true" className="size-4 shrink-0" />
      {t('producto.agotado')}
    </span>
  );
}

/** Botón que, una vez agregado el producto, se vuelve selector de cantidad. */
function AgregarRapido({ producto }: { producto: Producto }) {
  const { lineas, agregar, ponerCantidad, quitar } = useCarrito();
  const { t } = useIdioma();
  const enCarrito = lineas.find((l) => l.productoId === producto.id)?.cantidad ?? 0;
  const anadir = useRef<HTMLButtonElement>(null);
  const mas = useRef<HTMLButtonElement>(null);
  // Al cambiar un control por otro, el foco pasa al nuevo en vez de perderse.
  const mover = useRef(false);

  useEffect(() => {
    if (!mover.current) return;
    mover.current = false;
    (enCarrito > 0 ? mas.current : anadir.current)?.focus({ preventScroll: true });
  }, [enCarrito]);

  if (enCarrito > 0)
    return (
      <Cantidad
        compacta
        producto={producto}
        valor={enCarrito}
        refMas={mas}
        alCambiar={(n) => ponerCantidad(producto, n)}
        alQuitar={() => {
          mover.current = true;
          quitar([producto.id]);
        }}
      />
    );
  return (
    <button
      ref={anadir}
      type="button"
      className="boton boton-primario w-full px-3"
      disabled={producto.disponible < 1}
      aria-label={t('producto.agregarA', { nombre: producto.nombre })}
      onClick={() => {
        mover.current = true;
        agregar(producto, 1);
      }}
    >
      <Plus aria-hidden="true" className="hidden size-5 sm:block" />
      {t('producto.agregar')}
    </button>
  );
}

export function TarjetaProducto({ producto, className = '' }: { producto: Producto; className?: string }) {
  const { rol } = useSesion();
  const { t } = useIdioma();
  return (
    <li
      className={`group tarjeta relative flex flex-col overflow-hidden transition-shadow hover:shadow-alta ${className}`}
    >
      <ImagenProducto producto={producto} className="aspect-4/3" />
      {producto.tipoCultivo !== 'tradicional' && (
        <span className="insignia absolute top-2 left-2 max-w-[calc(100%-1rem)] bg-fondo text-profundo shadow-suave">
          <Leaf aria-hidden="true" className="size-3.5 shrink-0" />
          {t(`cultivo.${producto.tipoCultivo}`)}
        </span>
      )}
      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <h3 className="text-cuerpo font-medium">
          {/* El ::after hace clicable toda la tarjeta; los controles de compra quedan por encima. */}
          <Link
            to={`/productos/${producto.slug}`}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
          >
            {producto.nombre}
          </Link>
        </h3>
        <p className="text-apoyo text-debil">{producto.finca.nombre}</p>
        <p className="flex items-center gap-1 text-apoyo text-debil">
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          {producto.finca.municipio.nombre}
        </p>
        <Disponibilidad producto={producto} />
        <p className="mt-auto pt-2 font-titulo text-h4 font-bold">
          {formatoPrecio(producto.precio)}
          <span className="font-cuerpo text-apoyo font-normal text-debil"> /{producto.unidad}</span>
        </p>
        {puedeComprar(rol) && (
          <div className="relative z-1 mt-2">
            <AgregarRapido producto={producto} />
          </div>
        )}
      </div>
    </li>
  );
}

export function ListaProductos({ productos, columnas = 4 }: { productos: Producto[]; columnas?: 3 | 4 }) {
  return (
    <ul className={`grid grid-cols-2 gap-3 max-sm:amplio:grid-cols-1 md:grid-cols-3 md:gap-5 ${columnas === 4 ? 'lg:grid-cols-4' : ''}`}>
      {productos.map((p) => (
        <TarjetaProducto key={p.id} producto={p} />
      ))}
    </ul>
  );
}
