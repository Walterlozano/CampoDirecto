export const TRAZO_BROTE =
  'M31.5 50V30H35v20zM33 45c-11 0-16-5-16-14 10 0 16 5 16 14zM34 39c0-13 7-22 18-24 1 14-5 23-18 24zM20 49.5h27V53H20z';

export function Isotipo({ className, sobreVerde = false }: { className?: string; sobreVerde?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" className={sobreVerde ? 'fill-fondo' : 'fill-marca'} />
      <circle cx="17" cy="17" r="6" className="fill-ambar" />
      <path
        className={sobreVerde ? 'fill-marca' : 'fill-fondo'}
        d={TRAZO_BROTE}
      />
    </svg>
  );
}

/** Logo sobre el encabezado verde: isotipo invertido y texto blanco. */
export function Logo() {
  return (
    <span className="sin-espaciar flex items-center gap-2 text-h4 text-fondo">
      <Isotipo sobreVerde className="size-9" />
      <span className="font-titulo">
        <span className="font-bold">Campo</span>
        <span className="font-medium">Directo</span>
      </span>
    </span>
  );
}
