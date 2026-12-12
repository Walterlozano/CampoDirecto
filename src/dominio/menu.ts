import type { Rol } from './tipos.ts';

export type IconoMenu = 'productos' | 'productores' | 'pedidos' | 'finca' | 'administracion' | 'cuenta' | 'ayuda';

export interface OpcionMenu {
  ruta: string;
  nombre: string;
  /** Versión para el menú inferior del móvil. */
  corto: string;
  icono: IconoMenu;
}

const PEDIDOS: OpcionMenu = { ruta: '/pedidos', nombre: 'Compras y pedidos', corto: 'Pedidos', icono: 'pedidos' };
const FINCA: OpcionMenu = { ruta: '/mi-finca', nombre: 'Mi finca', corto: 'Mi finca', icono: 'finca' };
const ADMIN: OpcionMenu = {
  ruta: '/administracion', nombre: 'Administración', corto: 'Admin.', icono: 'administracion',
};

/** Mejora 2: siempre cinco opciones; solo la tercera cambia según el rol. */
export function menuPorRol(rol: Rol): OpcionMenu[] {
  const propia = rol === 'productor' ? FINCA : rol === 'administrador' ? ADMIN : PEDIDOS;
  return [
    { ruta: '/', nombre: 'Productos', corto: 'Productos', icono: 'productos' },
    { ruta: '/productores', nombre: 'Productores', corto: 'Productores', icono: 'productores' },
    propia,
    { ruta: '/cuenta', nombre: 'Mi cuenta', corto: 'Mi cuenta', icono: 'cuenta' },
    { ruta: '/ayuda', nombre: 'Ayuda e información', corto: 'Ayuda', icono: 'ayuda' },
  ];
}

export function opcionActiva(opcion: OpcionMenu, ruta: string) {
  const bajo = (base: string) => ruta === base || ruta.startsWith(`${base}/`);
  if (opcion.ruta === '/') return ruta === '/' || bajo('/productos');
  if (opcion.ruta === '/pedidos') return bajo('/pedidos') || bajo('/carrito');
  if (opcion.ruta === '/cuenta')
    return ['/cuenta', '/ingresar', '/registro', '/recuperar', '/restablecer'].some(bajo);
  return bajo(opcion.ruta);
}

export const puedeComprar = (rol: Rol) => rol === 'visitante' || rol === 'comprador';
