import { CircleCheck, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

export function Cargando({ texto, tarjetas = true }: { texto: string; tarjetas?: boolean }) {
  if (!tarjetas)
    return (
      <p role="status" className="animate-pulse text-debil">
        {texto}…
      </p>
    );
  return (
    <div role="status" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      <span className="sr-only">{texto}</span>
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="tarjeta animate-pulse overflow-hidden">
          <div className="aspect-4/3 bg-relleno" />
          <div className="flex flex-col gap-3 p-4">
            <div className="h-4 w-3/4 rounded-full bg-verde-claro" />
            <div className="h-4 w-1/2 rounded-full bg-relleno" />
            <div className="h-11 rounded-full bg-relleno" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Fallo({ alReintentar }: { alReintentar(): void }) {
  return (
    <div role="alert" className="tarjeta flex flex-col items-start gap-3 p-6">
      <p className="flex items-center gap-2 font-medium text-error">
        <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
        No pudimos cargar la información.
      </p>
      <p>Revisa tu conexión e inténtalo de nuevo.</p>
      <button type="button" className="boton boton-primario" onClick={alReintentar}>
        Reintentar
      </button>
    </div>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-trazo-debil bg-relleno p-6 md:p-8">
      <p className="font-titulo text-h4 font-medium">{titulo}</p>
      {children}
    </div>
  );
}

export function MensajeError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="flex gap-2 text-error">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function MensajeExito({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex gap-2 text-profundo">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
