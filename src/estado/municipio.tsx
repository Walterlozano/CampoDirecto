import { createContext, use, useState, type ReactNode } from 'react';
import { useZonas } from '../datos/consultas.ts';
import { verificarCobertura, type ResultadoCobertura } from '../dominio/cobertura.ts';
import { guardar, leer } from './almacen.ts';

const CLAVE = 'campodirecto.municipio';

interface EstadoMunicipio {
  texto: string;
  consultar(texto: string): void;
  /** null mientras no se haya consultado o no hayan cargado las zonas. */
  resultado: ResultadoCobertura | null;
}

const Contexto = createContext<EstadoMunicipio | null>(null);

/** Municipio de entrega elegido: lo comparten el encabezado, el verificador y la ficha de producto. */
export function ProveedorMunicipio({ children }: { children: ReactNode }) {
  const zonas = useZonas();
  const [texto, setTexto] = useState(() => leer(CLAVE) ?? '');
  const valor: EstadoMunicipio = {
    texto,
    consultar(nuevo) {
      setTexto(nuevo);
      guardar(CLAVE, nuevo);
    },
    resultado: texto && zonas.data ? verificarCobertura(zonas.data, texto) : null,
  };
  return <Contexto value={valor}>{children}</Contexto>;
}

export function useMunicipio() {
  const valor = use(Contexto);
  if (!valor) throw new Error('useMunicipio necesita ProveedorMunicipio');
  return valor;
}
