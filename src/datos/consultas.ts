import { useQuery } from '@tanstack/react-query';
import { obtenerServicios } from './repositorio.ts';

export const useProductos = () =>
  useQuery({ queryKey: ['productos'], queryFn: async () => (await obtenerServicios()).repositorio.productos() });

export const useFincas = () =>
  useQuery({ queryKey: ['fincas'], queryFn: async () => (await obtenerServicios()).repositorio.fincas() });

export const useZonas = () =>
  useQuery({ queryKey: ['zonas'], queryFn: async () => (await obtenerServicios()).repositorio.zonas() });

// Lo que empieza por "privado" se borra de la caché al cambiar de cuenta.
export const useDirecciones = (usuarioId: string) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'direcciones'],
    queryFn: async () => (await obtenerServicios()).cuentas.direcciones(),
  });

/** Con `revisarCadaMs`, se vuelve a pedir solo para notar cambios (lo usan los avisos). */
export const useMisPedidos = (usuarioId: string, revisarCadaMs?: number) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'pedidos'],
    queryFn: async () => (await obtenerServicios()).pedidos.misPedidos(),
    refetchInterval: revisarCadaMs,
    refetchIntervalInBackground: Boolean(revisarCadaMs),
  });

export const usePedidosRecibidos = (usuarioId: string, revisarCadaMs?: number) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'pedidos-recibidos'],
    queryFn: async () => (await obtenerServicios()).finca.pedidosRecibidos(),
    refetchInterval: revisarCadaMs,
    refetchIntervalInBackground: Boolean(revisarCadaMs),
  });

export const useMisProductos = (usuarioId: string) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'mis-productos'],
    queryFn: async () => (await obtenerServicios()).finca.misProductos(),
  });

export const useFincasPorRevisar = (usuarioId: string) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'fincas-por-revisar'],
    queryFn: async () => (await obtenerServicios()).administracion.fincas(),
  });

export const useMetricas = (usuarioId: string) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'metricas'],
    queryFn: async () => (await obtenerServicios()).administracion.metricas(),
  });

export const useMiFinca = (usuarioId: string) =>
  useQuery({
    queryKey: ['privado', usuarioId, 'finca'],
    queryFn: async () => (await obtenerServicios()).cuentas.miFinca(),
  });
