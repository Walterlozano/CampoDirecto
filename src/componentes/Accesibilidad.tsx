import { Accessibility, RotateCcw, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AJUSTES, ETIQUETA_TAMANO, TAMANOS } from '../dominio/accesibilidad.ts';
import { useAccesibilidad } from '../estado/accesibilidad.tsx';

/** Va a la izquierda: a la derecha están el aviso del carrito y los botones de cantidad. */
export function BotonAccesibilidad() {
  const { abrirPanel } = useAccesibilidad();
  const { pathname } = useLocation();
  // Esa página ya muestra las opciones.
  if (pathname === '/accesibilidad') return null;
  // En móvil queda por encima del menú y de la barra del carrito o de compra.
  const altura = pathname.startsWith('/productos/') ? 'bottom-52 amplio:bottom-24' : 'bottom-34 amplio:bottom-46';
  return (
    <button
      type="button"
      onClick={abrirPanel}
      aria-haspopup="dialog"
      aria-label="Opciones de accesibilidad"
      title="Accesibilidad"
      className={`fixed left-3 z-20 grid size-[44px] place-items-center rounded-full border-2 border-fondo bg-marca text-fondo shadow-alta hover:bg-profundo focus-visible:shadow-[0_0_0_8px_var(--color-fondo)] md:bottom-6 md:left-6 md:amplio:bottom-6 ${altura}`}
    >
      <Accessibility aria-hidden="true" className="size-[22px]" />
    </button>
  );
}

export function ControlesAccesibilidad() {
  const { preferencias, cambiar, restablecer } = useAccesibilidad();
  const [restablecidas, setRestablecidas] = useState(false);
  const id = useId();

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="font-medium">Tamaño del texto</legend>
        <div className="mt-1 flex flex-col">
          {TAMANOS.map((t) => (
            <label key={t} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={`${id}-texto`}
                checked={preferencias.texto === t}
                onChange={() => {
                  setRestablecidas(false);
                  cambiar({ texto: t });
                }}
                className="size-5 shrink-0 accent-marca"
              />
              {ETIQUETA_TAMANO[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="border-t border-trazo-debil pt-4">
        <legend className="sr-only">Lectura y movimiento</legend>
        {AJUSTES.map(({ clave, nombre, ayuda }) => (
          <div key={clave} className="flex gap-3 py-2">
            <input
              id={`${id}-${clave}`}
              type="checkbox"
              checked={preferencias[clave]}
              aria-describedby={`${id}-${clave}-ayuda`}
              onChange={(e) => {
                setRestablecidas(false);
                cambiar({ [clave]: e.target.checked });
              }}
              className="mt-0.5 size-6 shrink-0 cursor-pointer accent-marca"
            />
            <div>
              <label htmlFor={`${id}-${clave}`} className="block cursor-pointer font-medium">
                {nombre}
              </label>
              <p id={`${id}-${clave}-ayuda`} className="text-apoyo text-debil">
                {ayuda}
              </p>
            </div>
          </div>
        ))}
      </fieldset>

      <div className="flex flex-col items-start gap-2 border-t border-trazo-debil pt-4">
        <button
          type="button"
          className="boton boton-contorno"
          onClick={() => {
            restablecer();
            setRestablecidas(true);
          }}
        >
          <RotateCcw aria-hidden="true" className="size-5" />
          Restablecer
        </button>
        <p role="status" className="text-apoyo text-profundo">
          {restablecidas && 'Opciones restablecidas.'}
        </p>
        <p className="text-apoyo text-debil">Se guardan solo en este navegador.</p>
      </div>
    </div>
  );
}

export function PanelAccesibilidad() {
  const { panelAbierto, cerrarPanel } = useAccesibilidad();
  const { pathname } = useLocation();
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (panelAbierto && !d.open) d.showModal();
    if (!panelAbierto && d.open) d.close();
  }, [panelAbierto]);

  useEffect(() => cerrarPanel(), [pathname, cerrarPanel]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="panel-accesibilidad"
      onClose={cerrarPanel}
      onClick={(e) => e.target === e.currentTarget && cerrarPanel()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-sm bg-fondo text-fuerte"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-trazo-debil px-4 py-3">
          <h2 id="panel-accesibilidad" className="text-h4 font-semibold">
            Accesibilidad
          </h2>
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full text-marca hover:bg-verde-claro"
            aria-label="Cerrar accesibilidad"
            onClick={cerrarPanel}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        {panelAbierto && (
          <div className="flex-1 overflow-y-auto p-4">
            <ControlesAccesibilidad />
            <Link to="/accesibilidad" onClick={cerrarPanel} className="enlace mt-2 inline-flex min-h-11 items-center">
              Declaración de accesibilidad
            </Link>
          </div>
        )}
      </div>
    </dialog>
  );
}
