import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { useMiFinca, useMisPedidos, usePedidosRecibidos } from '../datos/consultas.ts';
import { avisosDePedidos, estadosDe, type Aviso, type EstadosVistos } from '../dominio/avisos.ts';
import type { Pedido } from '../dominio/pedidos.ts';
import { registrar } from '../observabilidad/registro.ts';
import { guardar, leer } from './almacen.ts';
import { useSesion } from './sesion.tsx';

const CLAVE = 'campodirecto.avisos';
/** Cada cuánto se revisan los pedidos mientras la app está abierta. */
export const INTERVALO_AVISOS = 30_000;

export const avisosSoportados = () =>
  typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;

const permisoActual = (): NotificationPermission => (avisosSoportados() ? Notification.permission : 'denied');

const registrarTrabajador = () => navigator.serviceWorker.register('/sw.js');

/** Con el service worker cuando está (lo exige Android); si no, con la API directa. */
export async function mostrarAviso(aviso: Aviso) {
  if (permisoActual() !== 'granted') return;
  const opciones = { body: aviso.cuerpo, icon: '/favicon.svg', tag: aviso.etiqueta, data: { url: aviso.url } };
  try {
    const trabajador = await navigator.serviceWorker.getRegistration();
    if (trabajador) await trabajador.showNotification(aviso.titulo, opciones);
    else new Notification(aviso.titulo, opciones);
  } catch (error) {
    registrar('aviso', 'aviso_no_mostrado', { error: String(error) });
  }
}

interface EstadoAvisos {
  soportados: boolean;
  permiso: NotificationPermission;
  /** La persona los pidió y el navegador los permite. */
  activos: boolean;
  activar(): Promise<void>;
  desactivar(): void;
}

const Contexto = createContext<EstadoAvisos | null>(null);

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [permiso, setPermiso] = useState(permisoActual);
  const [pedidos, setPedidos] = useState(() => leer(CLAVE) === 'si');
  const activos = pedidos && permiso === 'granted';

  useEffect(() => {
    if (activos) registrarTrabajador().catch((error: unknown) => registrar('aviso', 'trabajador_fallido', { error: String(error) }));
  }, [activos]);

  async function activar() {
    if (!avisosSoportados()) return;
    const respuesta = await Notification.requestPermission();
    setPermiso(respuesta);
    if (respuesta !== 'granted') return;
    await registrarTrabajador();
    await navigator.serviceWorker.ready;
    guardar(CLAVE, 'si');
    setPedidos(true);
    await mostrarAviso({
      titulo: 'Avisos activados',
      cuerpo: 'Te avisaremos cuando cambie uno de tus pedidos.',
      url: '/cuenta',
      etiqueta: 'avisos-activados',
    });
  }

  function desactivar() {
    guardar(CLAVE, 'no');
    setPedidos(false);
  }

  return (
    <Contexto value={{ soportados: avisosSoportados(), permiso, activos, activar, desactivar }}>
      {children}
      {activos && <VigiaPedidos />}
    </Contexto>
  );
}

export function useAvisos() {
  const valor = use(Contexto);
  if (!valor) throw new Error('useAvisos necesita ProveedorAvisos');
  return valor;
}

// Lo último que vio cada cuenta, mientras la pestaña siga abierta.
const vistos = new Map<string, EstadosVistos>();

function useAvisarCambios(usuarioId: string, rol: 'comprador' | 'productor', pedidos: Pedido[] | undefined) {
  useEffect(() => {
    if (!pedidos) return;
    for (const aviso of avisosDePedidos(vistos.get(usuarioId), pedidos, rol)) void mostrarAviso(aviso);
    vistos.set(usuarioId, estadosDe(pedidos));
  }, [usuarioId, rol, pedidos]);
}

function VigiaComprador({ usuarioId }: { usuarioId: string }) {
  useAvisarCambios(usuarioId, 'comprador', useMisPedidos(usuarioId, INTERVALO_AVISOS).data);
  return null;
}

function VigiaFinca({ usuarioId }: { usuarioId: string }) {
  useAvisarCambios(usuarioId, 'productor', usePedidosRecibidos(usuarioId, INTERVALO_AVISOS).data);
  return null;
}

function VigiaProductor({ usuarioId }: { usuarioId: string }) {
  // Solo una finca validada recibe pedidos.
  return useMiFinca(usuarioId).data?.estado === 'validada' ? <VigiaFinca usuarioId={usuarioId} /> : null;
}

/** Revisa los pedidos de quien ingresó y avisa de lo que cambió desde la última revisión. */
function VigiaPedidos() {
  const { perfil } = useSesion();
  if (perfil?.rol === 'comprador') return <VigiaComprador key={perfil.id} usuarioId={perfil.id} />;
  if (perfil?.rol === 'productor') return <VigiaProductor key={perfil.id} usuarioId={perfil.id} />;
  return null;
}
