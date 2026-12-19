import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId, useRef } from 'react';
import { Link } from 'react-router';
import type { Producto } from '../dominio/tipos.ts';
import { useIdioma } from '../estado/idioma.tsx';
import { TarjetaProducto } from './TarjetaProducto.tsx';

const FLECHA =
  'grid size-11 place-items-center rounded-full border border-trazo-fuerte text-fuerte transition-colors hover:bg-verde-claro';

export function CarruselProductos({
  titulo,
  productos,
  verTodo,
}: {
  titulo: string;
  productos: Producto[];
  verTodo?: string;
}) {
  const id = useId();
  const lista = useRef<HTMLUListElement>(null);
  const { t } = useIdioma();

  const desplazar = (sentido: -1 | 1) => {
    const ul = lista.current;
    ul?.scrollBy({ left: sentido * ul.clientWidth * 0.8 });
  };

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={id} className="titulo-seccion">
          {titulo}
        </h2>
        <div className="flex items-center gap-2">
          {verTodo && (
            <Link to={verTodo} className="enlace mr-2 inline-flex min-h-11 items-center">
              {t('carrusel.verTodo')}
            </Link>
          )}
          <button type="button" onClick={() => desplazar(-1)} aria-label={t('carrusel.anteriores', { titulo })} className={FLECHA}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button type="button" onClick={() => desplazar(1)} aria-label={t('carrusel.siguientes', { titulo })} className={FLECHA}>
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
      <ul ref={lista} className="-mx-1 flex snap-x gap-3 overflow-x-auto scroll-smooth px-1 pt-1 pb-3">
        {productos.map((p) => (
          <TarjetaProducto key={p.id} producto={p} className="w-56 max-w-[85%] flex-none snap-start sm:w-64" />
        ))}
      </ul>
    </section>
  );
}
