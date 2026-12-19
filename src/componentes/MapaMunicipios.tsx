import { ExternalLink, MapPin, Sprout, Truck } from 'lucide-react';
import { useState } from 'react';
import { formatoPrecio } from '../dominio/formato.ts';
import type { Finca, Zona } from '../dominio/tipos.ts';
import { useIdioma } from '../estado/idioma.tsx';

const lugar = (zona: Zona | null) => `${zona ? `${zona.nombre}, ` : ''}Valle del Cauca, Colombia`;

/** Solo se ubica el municipio: la dirección de cada finca no es pública. */
export function MapaMunicipios({ zonas, fincas }: { zonas: Zona[]; fincas: Finca[] }) {
  const [elegido, setElegido] = useState<string | null>(null);
  const { idioma, t, tn } = useIdioma();
  const cuentaFincas = (n: number) => (n === 0 ? t('mapa.sinFincas') : tn('mapa.fincas', n));
  const opciones = zonas.filter((z) => z.entrega || fincas.some((f) => f.municipio.id === z.id));
  const zona = opciones.find((z) => z.id === elegido) ?? null;
  const consulta = encodeURIComponent(lugar(zona));
  const fincasDe = (z: Zona) => fincas.filter((f) => f.municipio.id === z.id);
  const fincasAqui = zona ? fincasDe(zona) : [];
  const conEntrega = zonas.filter((z) => z.entrega).length;

  return (
    <section aria-labelledby="mapa" className="flex flex-col gap-5">
      <div>
        <h2 id="mapa" className="titulo-seccion">
          {t('mapa.titulo')}
        </h2>
        <p className="mt-1 text-debil">{t('mapa.texto')}</p>
      </div>

      <div className="grid overflow-hidden rounded-3xl border border-trazo-debil bg-fondo shadow-suave lg:grid-cols-[19rem_1fr]">
        {/* Móvil: una fila que se desliza. Escritorio: una lista con el detalle de cada municipio. */}
        <div
          role="group"
          aria-label={t('mapa.municipios')}
          className="flex snap-x gap-2 overflow-x-auto border-b border-trazo-debil p-4 [scrollbar-width:none] lg:max-h-160 lg:snap-none lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-3"
        >
          {[null, ...opciones].map((z) => {
            const activo = z?.id === zona?.id;
            const detalle = z
              ? [
                  z.entrega ? t('mapa.envio', { precio: formatoPrecio(z.entrega.costoEnvio) }) : t('mapa.sinEntrega'),
                  cuentaFincas(fincasDe(z).length),
                ]
              : [t('mapa.nMunicipios', { n: conEntrega }), cuentaFincas(fincas.length)];
            return (
              <button
                key={z?.id ?? 'todos'}
                type="button"
                aria-pressed={activo}
                onClick={() => setElegido(z?.id ?? null)}
                className="group flex min-h-11 shrink-0 snap-start items-center gap-3 rounded-full border border-trazo-fuerte bg-fondo px-4 text-left text-apoyo font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-200 hover:border-marca hover:bg-verde-claro aria-pressed:border-marca aria-pressed:bg-marca aria-pressed:text-fondo aria-pressed:shadow-suave lg:w-full lg:rounded-2xl lg:border-transparent lg:px-3 lg:py-2 lg:text-cuerpo lg:whitespace-normal lg:hover:border-transparent lg:aria-pressed:border-marca"
              >
                <span className="hidden size-8 shrink-0 place-items-center rounded-full bg-verde-claro text-profundo transition-colors group-aria-pressed:bg-fondo/15 group-aria-pressed:text-fondo lg:grid">
                  <MapPin aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block">{z?.nombre ?? t('mapa.todoElValle')}</span>
                  <span className="hidden text-apoyo font-normal text-debil group-aria-pressed:text-fondo/85 lg:block">
                    {detalle.join(' · ')}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative flex flex-col md:min-h-120 lg:min-h-140">
          {/* El iframe llena un contenedor de tamaño fijo: así Google dibuja el mapa completo. */}
          <div className="relative h-72 bg-relleno sm:h-80 md:absolute md:inset-0 md:h-auto">
            {/* key: cada municipio monta un iframe nuevo y así no llena el historial del navegador. */}
            <iframe
              key={consulta}
              title={t('mapa.deGoogle', { lugar: lugar(zona) })}
              src={`https://www.google.com/maps?q=${consulta}&z=${zona ? 12 : 9}&hl=${idioma}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer"
              allowFullScreen
              className="absolute inset-0 size-full border-0"
            />
          </div>

          <div
            key={zona?.id ?? 'todos'}
            role="status"
            className="flex animate-entrar flex-col gap-3 p-5 md:absolute md:bottom-5 md:left-5 md:w-88 md:rounded-2xl md:border md:border-trazo-debil md:bg-fondo/95 md:shadow-alta md:backdrop-blur-md"
          >
            <p className="flex items-center gap-2 font-titulo text-h4 font-semibold">
              <MapPin aria-hidden="true" className="size-5 shrink-0 text-marca" />
              {zona?.nombre ?? 'Valle del Cauca'}
            </p>
            <p className="flex items-start gap-2">
              <Truck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
              {zona
                ? zona.entrega
                  ? t('mapa.entregamosAqui', { precio: formatoPrecio(zona.entrega.costoEnvio) })
                  : t('mapa.noEntregamos')
                : t('mapa.entregamosEn', { n: conEntrega })}
            </p>
            <p className="flex items-start gap-2">
              <Sprout aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
              {zona
                ? fincasAqui.map((f) => f.nombre).join(', ') || t('mapa.sinFincasValidadas')
                : tn('mapa.validadas', fincas.length)}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${consulta}`}
              target="_blank"
              rel="noreferrer"
              className="boton boton-contorno mt-1 self-start text-apoyo"
            >
              {t('mapa.abrir')}
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only">{t('mapa.pestanaNueva')}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
