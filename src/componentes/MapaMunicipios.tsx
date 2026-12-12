import { ExternalLink, Sprout, Truck } from 'lucide-react';
import { useState } from 'react';
import { formatoPrecio } from '../dominio/formato.ts';
import type { Finca, Zona } from '../dominio/tipos.ts';

const lugar = (zona: Zona | null) => `${zona ? `${zona.nombre}, ` : ''}Valle del Cauca, Colombia`;

/** Solo se ubica el municipio: la dirección de cada finca no es pública. */
export function MapaMunicipios({ zonas, fincas }: { zonas: Zona[]; fincas: Finca[] }) {
  const [elegido, setElegido] = useState<string | null>(null);
  const opciones = zonas.filter((z) => z.entrega || fincas.some((f) => f.municipio.id === z.id));
  const zona = opciones.find((z) => z.id === elegido) ?? null;
  const consulta = encodeURIComponent(lugar(zona));
  const fincasAqui = fincas.filter((f) => f.municipio.id === zona?.id);

  return (
    <section aria-labelledby="mapa" className="flex flex-col gap-5">
      <div>
        <h2 id="mapa" className="titulo-seccion">
          De dónde viene y hasta dónde llega
        </h2>
        <p className="mt-1 text-debil">Elige un municipio para verlo en el mapa.</p>
      </div>
      <div className="grid overflow-hidden rounded-3xl border border-trazo-debil lg:grid-cols-[22rem_1fr]">
        <div className="flex min-w-0 flex-col gap-5 p-5 md:p-7">
          <div role="group" aria-label="Municipios" className="flex flex-wrap gap-2">
            {[null, ...opciones].map((z) => {
              const activo = z?.id === zona?.id;
              return (
                <button
                  key={z?.id ?? 'todos'}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setElegido(z?.id ?? null)}
                  className="chip whitespace-normal aria-pressed:border-marca aria-pressed:bg-marca aria-pressed:text-fondo"
                >
                  {z?.nombre ?? 'Todo el Valle'}
                </button>
              );
            })}
          </div>
          <div role="status" className="flex flex-col gap-2 border-t border-trazo-debil pt-5">
            <p className="font-titulo text-h4 font-medium">{zona?.nombre ?? 'Valle del Cauca'}</p>
            <p className="flex items-center gap-2">
              <Truck aria-hidden="true" className="size-5 shrink-0 text-marca" />
              {zona
                ? zona.entrega
                  ? `Entregamos aquí. Envío: ${formatoPrecio(zona.entrega.costoEnvio)}`
                  : 'Todavía no entregamos aquí.'
                : `Entregamos en ${zonas.filter((z) => z.entrega).length} municipios.`}
            </p>
            <p className="flex items-center gap-2">
              <Sprout aria-hidden="true" className="size-5 shrink-0 text-marca" />
              {zona
                ? fincasAqui.map((f) => f.nombre).join(', ') || 'Aún no hay fincas validadas aquí.'
                : `${fincas.length} ${fincas.length === 1 ? 'finca validada' : 'fincas validadas'}.`}
            </p>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${consulta}`}
            target="_blank"
            rel="noreferrer"
            className="enlace mt-auto inline-flex min-h-11 items-center gap-2 self-start"
          >
            Abrir en Google Maps
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only">(pestaña nueva)</span>
          </a>
        </div>
        {/* key: cada municipio monta un iframe nuevo y así no llena el historial del navegador. */}
        <iframe
          key={consulta}
          title={`Mapa de Google: ${lugar(zona)}`}
          src={`https://www.google.com/maps?q=${consulta}&z=${zona ? 12 : 9}&hl=es&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer"
          allowFullScreen
          className="h-80 w-full border-0 bg-relleno md:h-96 lg:h-full lg:min-h-112"
        />
      </div>
    </section>
  );
}
