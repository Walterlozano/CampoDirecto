import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react';
import { ErrorCuenta, MINIMO_CONTRASENA } from '../dominio/cuentas.ts';
import { describirError, registrar } from '../observabilidad/registro.ts';
import { EscenaValle } from './ilustraciones.tsx';

export function Campo({
  etiqueta,
  ayuda,
  ...resto
}: { etiqueta: string; ayuda?: string } & Omit<ComponentProps<'input'>, 'id' | 'className'>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {etiqueta}
      </label>
      <input id={id} className="campo" aria-describedby={ayuda ? `${id}-ayuda` : undefined} {...resto} />
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-apoyo text-debil">
          {ayuda}
        </p>
      )}
    </div>
  );
}

export function CampoContrasena({ etiqueta = 'Contraseña', nueva = false }: { etiqueta?: string; nueva?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icono = visible ? EyeOff : Eye;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          id={id}
          name="contrasena"
          type={visible ? 'text' : 'password'}
          required
          minLength={nueva ? MINIMO_CONTRASENA : undefined}
          maxLength={72}
          autoComplete={nueva ? 'new-password' : 'current-password'}
          aria-describedby={nueva ? `${id}-ayuda` : undefined}
          className="campo pr-14"
        />
        <button
          type="button"
          aria-label="Mostrar contraseña"
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
          className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-xl text-marca hover:bg-verde-claro"
        >
          <Icono aria-hidden="true" className="size-5" />
        </button>
      </div>
      {nueva && (
        <p id={`${id}-ayuda`} className="text-apoyo text-debil">
          Mínimo {MINIMO_CONTRASENA} caracteres.
        </p>
      )}
    </div>
  );
}

/** Estado de un formulario: evita envíos dobles y muestra un mensaje entendible si algo falla. */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  return {
    enviando,
    error,
    /** Devuelve true si la acción terminó bien. */
    async enviar(accion: () => Promise<unknown>) {
      if (enviando) return false;
      setEnviando(true);
      setError('');
      try {
        await accion();
        return true;
      } catch (e) {
        // Un ErrorCuenta ya trae un mensaje para la persona; igual se registra la causa técnica para investigar.
        registrar(e instanceof ErrorCuenta ? 'aviso' : 'error', 'accion_fallida', { ruta: location.pathname, error: describirError(e) });
        setError(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Inténtalo de nuevo.');
        return false;
      } finally {
        setEnviando(false);
      }
    },
  };
}

/** Lee los campos de texto de un formulario. La contraseña se entrega tal cual, sin recortar. */
export function leerCampos(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const datos = new FormData(e.currentTarget);
  return (nombre: string) => {
    const valor = datos.get(nombre);
    if (typeof valor !== 'string') return '';
    return nombre === 'contrasena' ? valor : valor.trim();
  };
}

export function MarcoCuenta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-3xl border border-trazo-debil shadow-suave lg:grid-cols-2">
      <title>{`${titulo} | CampoDirecto`}</title>
      <div className="flex flex-col gap-5 p-5 sm:p-8 lg:p-12">
        <h1 className="text-h3 font-bold md:text-h2">{titulo}</h1>
        {children}
      </div>
      <div className="hidden items-end bg-ambar-claro lg:flex">
        <EscenaValle className="w-full" />
      </div>
    </div>
  );
}
