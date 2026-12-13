import { TriangleAlert } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { describirError, nuevoCodigo, registrar } from '../observabilidad/registro.ts';

interface Estado {
  codigo: string | null;
}

/**
 * Si una pantalla falla al dibujarse, muestra un mensaje claro en lugar de una página en blanco y deja el
 * detalle técnico en el registro con un código que la persona puede mencionar al pedir ayuda.
 */
export class ErrorInesperado extends Component<{ children: ReactNode }, Estado> {
  override state: Estado = { codigo: null };

  static getDerivedStateFromError(): Estado {
    return { codigo: nuevoCodigo() };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    registrar('error', 'error_interfaz', {
      codigo: this.state.codigo,
      ruta: location.pathname,
      error: describirError(error),
      // Solo nombres de componentes, para saber dónde ocurrió.
      componentes: info.componentStack?.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6),
    });
  }

  override render() {
    if (!this.state.codigo) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6">
        <title>Algo salió mal | CampoDirecto</title>
        <p className="flex items-center gap-2 font-titulo text-h3 font-bold text-error">
          <TriangleAlert aria-hidden="true" className="size-7 shrink-0" />
          Algo salió mal
        </p>
        <p>
          Esta pantalla tuvo un problema. Tu carrito sigue guardado. Recarga la página; si vuelve a pasar, escríbenos y
          menciona el código <strong className="font-mono">{this.state.codigo}</strong>.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="boton boton-primario" onClick={() => location.reload()}>
            Recargar la página
          </button>
          <a href="/" className="boton boton-contorno">
            Ir al inicio
          </a>
        </div>
      </main>
    );
  }
}
