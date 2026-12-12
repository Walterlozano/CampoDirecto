import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { iniciales, leerPreferencias, type Preferencias, type Sistema } from '../dominio/accesibilidad.ts';
import { guardar, leer } from './almacen.ts';

const CLAVE = 'campodirecto.accesibilidad';

const sistema = (): Sistema => ({
  contraste: matchMedia('(prefers-contrast: more)').matches,
  movimiento: matchMedia('(prefers-reduced-motion: reduce)').matches,
});

/** Los estilos de cada ajuste están en estilos.css, según estos atributos de <html>. */
function aplicar(p: Preferencias) {
  const { dataset } = document.documentElement;
  dataset.texto = p.texto;
  dataset.contraste = p.contraste ? 'alto' : 'normal';
  dataset.espaciado = p.espaciado ? 'amplio' : 'normal';
  dataset.enlaces = p.enlaces ? 'resaltados' : 'normal';
  dataset.movimiento = p.movimiento ? 'reducido' : 'normal';
}

// Se aplica al cargar, antes del primer dibujo, para que la página no parpadee.
const alCargar = leerPreferencias(leer(CLAVE), sistema());
aplicar(alCargar);

interface EstadoAccesibilidad {
  preferencias: Preferencias;
  cambiar(cambio: Partial<Preferencias>): void;
  restablecer(): void;
  panelAbierto: boolean;
  abrirPanel(): void;
  cerrarPanel(): void;
}

const Contexto = createContext<EstadoAccesibilidad | null>(null);

export function ProveedorAccesibilidad({ children }: { children: ReactNode }) {
  const [preferencias, setPreferencias] = useState(alCargar);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const cerrarPanel = useCallback(() => setPanelAbierto(false), []);

  function poner(nuevas: Preferencias) {
    setPreferencias(nuevas);
    aplicar(nuevas);
    guardar(CLAVE, JSON.stringify(nuevas));
  }

  return (
    <Contexto
      value={{
        preferencias,
        cambiar: (cambio) => poner({ ...preferencias, ...cambio }),
        restablecer: () => poner(iniciales(sistema())),
        panelAbierto,
        abrirPanel: () => setPanelAbierto(true),
        cerrarPanel,
      }}
    >
      {children}
    </Contexto>
  );
}

export function useAccesibilidad() {
  const valor = use(Contexto);
  if (!valor) throw new Error('useAccesibilidad necesita ProveedorAccesibilidad');
  return valor;
}
