import { useState } from 'react';
import { Link } from 'react-router';
import { useProductos } from '../datos/consultas.ts';
import { Buscador } from './Encabezado.tsx';
import { VerificadorCobertura } from './VerificadorCobertura.tsx';

const MODOS = [
  { id: 'comprar', nombre: 'Comprar' },
  { id: 'cobertura', nombre: 'Ver si llega a mi zona' },
] as const;

/** Portada de ancho completo. En inicio el encabezado va encima, transparente. */
export function Portada() {
  const [modo, setModo] = useState<(typeof MODOS)[number]['id']>('comprar');
  const productos = useProductos();
  const sugeridos = productos.data?.filter((p) => p.disponible >= 1).slice(0, 4);

  return (
    <section
      aria-label="Bienvenida"
      className="sobre-verde relative isolate flex min-h-[min(92svh,48rem)] flex-col justify-center bg-profundo px-4 pt-24 pb-24 text-center text-fondo md:pt-32 md:pb-32 amplio:pt-12"
    >
      <img
        src="/portada.webp"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 -z-10 size-full object-cover object-[78%_50%] md:object-center"
      />
      {/* Oscurece solo detrás del texto: la foto conserva su luz y el contraste se cumple. */}
      <div className="velo-portada absolute inset-0 -z-10" />

      <h1 className="text-h2 font-semibold md:text-h1">Del surco a tu mesa, sin intermediarios.</h1>
      <p className="mx-auto mt-3 max-w-2xl text-balance md:text-h4">
        Frutas, verduras y tubérculos del Valle del Cauca, directo de quien los cultiva.
      </p>

      <div role="group" aria-label="¿Qué quieres hacer?" className="mt-7 flex flex-wrap justify-center gap-x-7">
        {MODOS.map(({ id, nombre }) => (
          <button
            key={id}
            type="button"
            aria-pressed={modo === id}
            onClick={() => setModo(id)}
            className="min-h-11 border-b-2 border-transparent font-medium transition-colors hover:border-fondo/60 aria-pressed:border-fondo aria-pressed:font-semibold"
          >
            {nombre}
          </button>
        ))}
      </div>

      <div className="mx-auto mt-4 w-full max-w-2xl">
        {modo === 'comprar' ? (
          <>
            <Buscador grande />
            <ul aria-label="Productos sugeridos" className="mt-4 flex min-h-11 flex-wrap justify-center gap-2">
              {sugeridos?.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/productos/${p.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-fondo/50 bg-fuerte/60 px-4 text-apoyo font-medium transition-colors hover:bg-fuerte"
                  >
                    {p.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <VerificadorCobertura className="text-left text-fuerte" />
        )}
      </div>
    </section>
  );
}
