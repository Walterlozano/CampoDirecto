import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useProductos } from '../datos/consultas.ts';
import { useIdioma } from '../estado/idioma.tsx';
import { Buscador } from './Encabezado.tsx';
import { VerificadorCobertura } from './VerificadorCobertura.tsx';

const MODOS = [
  { id: 'comprar', nombre: 'portada.comprar' },
  { id: 'cobertura', nombre: 'portada.cobertura' },
] as const;

/** Orden de entrada escalonada: cada bloque aparece un poco después del anterior. */
const paso = (i: number) => ({ '--i': i }) as CSSProperties;

/** Portada de ancho completo. En inicio el encabezado va encima, transparente. */
export function Portada() {
  const [modo, setModo] = useState<(typeof MODOS)[number]['id']>('comprar');
  const productos = useProductos();
  const { t } = useIdioma();
  const sugeridos = productos.data?.filter((p) => p.disponible >= 1).slice(0, 4);

  return (
    <section
      aria-label={t('portada.region')}
      className="sobre-verde relative isolate flex overflow-hidden min-h-[min(92svh,48rem)] flex-col justify-center bg-profundo px-4 pt-24 pb-24 text-center text-fondo md:pt-32 md:pb-32 amplio:pt-12"
    >
      <img
        src="/portada.webp"
        alt=""
        fetchPriority="high"
        className="portada-foto absolute inset-0 -z-10 size-full object-cover object-[78%_50%] md:object-center"
      />
      {/* Oscurece solo detrás del texto: la foto conserva su luz y el contraste se cumple. */}
      <div className="velo-portada absolute inset-0 -z-10" />

      <p
        style={paso(0)}
        className="portada-entra mx-auto inline-flex items-center gap-2.5 rounded-full border border-fondo/25 bg-fondo/10 px-4 py-1.5 text-apoyo font-medium shadow-suave backdrop-blur-md"
      >
        <span aria-hidden="true" className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-ambar opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-ambar" />
        </span>
        {t('portada.etiqueta')}
      </p>

      <h1
        style={paso(1)}
        className="texto-portada portada-entra mx-auto mt-5 max-w-4xl text-[clamp(2rem,6vw,4.5rem)] leading-[1.05] font-bold tracking-tight amplio:text-h1"
      >
        {t('portada.titulo')} <span className="trazo-portada text-ambar">{t('portada.tituloResaltado')}</span>
      </h1>
      <p
        style={paso(2)}
        className="texto-portada portada-entra mx-auto mt-6 max-w-2xl text-balance text-fondo/90 md:text-h4"
      >
        {t('portada.texto')}{' '}
        <strong className="font-semibold text-fondo">{t('portada.textoResaltado')}</strong>
      </p>

      <div
        role="group"
        aria-label={t('portada.queHacer')}
        style={paso(3)}
        className="portada-entra mx-auto mt-8 inline-flex flex-wrap justify-center gap-1 rounded-full border border-fondo/20 bg-fuerte/45 p-1 shadow-alta backdrop-blur-md"
      >
        {MODOS.map(({ id, nombre }) => (
          <button
            key={id}
            type="button"
            aria-pressed={modo === id}
            onClick={() => setModo(id)}
            className="min-h-11 rounded-full px-5 font-medium text-fondo/85 transition-[background-color,color,box-shadow] duration-300 hover:bg-fondo/10 hover:text-fondo aria-pressed:bg-fondo aria-pressed:font-semibold aria-pressed:text-profundo aria-pressed:shadow-suave"
          >
            {t(nombre)}
          </button>
        ))}
      </div>

      <div style={paso(4)} className="portada-entra mx-auto mt-5 w-full max-w-2xl">
        {modo === 'comprar' ? (
          <>
            <Buscador grande />
            <ul aria-label={t('portada.sugeridos')} className="mt-4 flex min-h-11 flex-wrap justify-center gap-2">
              {sugeridos?.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/productos/${p.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-fondo/40 bg-fuerte/55 px-4 text-apoyo font-medium shadow-suave backdrop-blur-sm transition-[background-color,border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-fondo/70 hover:bg-fuerte"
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
