import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { agregar, leerLineas, ponerCantidad, type LineaCarrito } from '../dominio/carrito.ts';
import type { Producto } from '../dominio/tipos.ts';
import { guardar, leer } from './almacen.ts';

const CLAVE = 'campodirecto.carrito';

interface Carrito {
  lineas: LineaCarrito[];
  /** Último cambio, para anunciarlo. */
  aviso: { id: number; texto: string } | null;
  agregar(producto: Producto, cantidad: number): void;
  ponerCantidad(producto: Producto, cantidad: number): void;
  quitar(productoIds: string[]): void;
  panelAbierto: boolean;
  abrirPanel(): void;
  cerrarPanel(): void;
}

const Contexto = createContext<Carrito | null>(null);

export function ProveedorCarrito({ children }: { children: ReactNode }) {
  const [lineas, setLineas] = useState(() => leerLineas(leer(CLAVE)));
  const [aviso, setAviso] = useState<Carrito['aviso']>(null);

  const [panelAbierto, setPanelAbierto] = useState(false);
  const abrirPanel = useCallback(() => {
    setAviso(null);
    setPanelAbierto(true);
  }, []);
  const cerrarPanel = useCallback(() => setPanelAbierto(false), []);

  useEffect(() => {
    const alCambiar = (e: StorageEvent) => {
      if (e.key === CLAVE) setLineas(leerLineas(e.newValue));
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  const cambiar = (nuevas: LineaCarrito[]) => {
    setLineas(nuevas);
    guardar(CLAVE, JSON.stringify(nuevas));
  };

  const valor: Carrito = {
    lineas,
    aviso,
    agregar(producto, cantidad) {
      const nuevas = agregar(lineas, producto, cantidad);
      const antes = lineas.find((l) => l.productoId === producto.id)?.cantidad ?? 0;
      const ahora = nuevas.find((l) => l.productoId === producto.id)?.cantidad ?? 0;
      cambiar(nuevas);
      const texto =
        ahora <= antes
          ? `Ya tienes en el carrito todo lo disponible de ${producto.nombre}.`
          : ahora - antes < cantidad
            ? `${producto.nombre}: agregamos solo lo que queda disponible.`
            : `${producto.nombre} agregado al carrito.`;
      setAviso({ id: Date.now(), texto });
    },
    ponerCantidad: (producto, cantidad) => cambiar(ponerCantidad(lineas, producto, cantidad)),
    quitar: (ids) => cambiar(lineas.filter((l) => !ids.includes(l.productoId))),
    panelAbierto,
    abrirPanel,
    cerrarPanel,
  };

  return <Contexto value={valor}>{children}</Contexto>;
}

export function useCarrito() {
  const carrito = use(Contexto);
  if (!carrito) throw new Error('useCarrito necesita ProveedorCarrito');
  return carrito;
}
