import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { obtenerServicios } from '../datos/repositorio.ts';
import type { Perfil } from '../dominio/cuentas.ts';
import type { Rol } from '../dominio/tipos.ts';

interface Sesion {
  estado: 'cargando' | 'lista' | 'error';
  perfil: Perfil | null;
  /** Solo decide qué se muestra; los permisos los pone la base de datos. */
  rol: Rol;
  reintentar(): void;
}

const Contexto = createContext<Sesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const consultas = useQueryClient();
  const [estado, setEstado] = useState<Sesion['estado']>('cargando');
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    let dejar = () => {};
    let anterior: string | null = null;
    const fallar = () => {
      if (!activo) return;
      setPerfil(null);
      setEstado('error');
    };
    obtenerServicios().then(({ cuentas }) => {
      if (!activo) return;
      dejar = cuentas.observar((nuevo) => {
        if (!activo) return;
        // Los datos privados de una persona no deben quedar en caché para la siguiente.
        if (anterior && anterior !== nuevo?.id) consultas.removeQueries({ queryKey: ['privado'] });
        anterior = nuevo?.id ?? null;
        setPerfil(nuevo);
        setEstado('lista');
      }, fallar);
    }, fallar);
    return () => {
      activo = false;
      dejar();
    };
  }, [consultas, intento]);

  const valor: Sesion = {
    estado,
    perfil,
    rol: perfil?.rol ?? 'visitante',
    reintentar() {
      setEstado('cargando');
      setIntento((n) => n + 1);
    },
  };
  return <Contexto value={valor}>{children}</Contexto>;
}

export function useSesion() {
  const sesion = use(Contexto);
  if (!sesion) throw new Error('useSesion necesita ProveedorSesion');
  return sesion;
}
