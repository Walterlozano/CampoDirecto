import { createContext, use, useState, type ReactNode } from 'react';
import {
  elegirIdioma,
  traducir,
  traducirPlural,
  type Clave,
  type ClavePlural,
  type Idioma,
  type Valores,
} from '../dominio/idioma.ts';
import { guardar, leer } from './almacen.ts';

const CLAVE = 'campodirecto.idioma';

/** <html lang> sigue al idioma elegido: los lectores de pantalla y el navegador lo usan. */
function aplicar(idioma: Idioma) {
  document.documentElement.lang = idioma === 'es' ? 'es-CO' : 'en';
}

// Se aplica al cargar, antes del primer dibujo.
const alCargar = elegirIdioma(leer(CLAVE), typeof navigator === 'undefined' ? [] : navigator.languages);
aplicar(alCargar);

interface EstadoIdioma {
  idioma: Idioma;
  cambiar(idioma: Idioma): void;
  t(clave: Clave, valores?: Valores): string;
  tn(base: ClavePlural, n: number, valores?: Valores): string;
}

const Contexto = createContext<EstadoIdioma | null>(null);

export function ProveedorIdioma({ children }: { children: ReactNode }) {
  const [idioma, setIdioma] = useState(alCargar);
  return (
    <Contexto
      value={{
        idioma,
        cambiar(nuevo) {
          setIdioma(nuevo);
          aplicar(nuevo);
          guardar(CLAVE, nuevo);
        },
        t: (clave, valores) => traducir(idioma, clave, valores),
        tn: (base, n, valores) => traducirPlural(idioma, base, n, valores),
      }}
    >
      {children}
    </Contexto>
  );
}

export function useIdioma() {
  const valor = use(Contexto);
  if (!valor) throw new Error('useIdioma necesita ProveedorIdioma');
  return valor;
}
