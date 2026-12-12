import type { Municipio, Rol } from './tipos.ts';

export interface Perfil {
  id: string;
  correo: string;
  nombre: string;
  telefono: string;
  rol: Exclude<Rol, 'visitante'>;
}

export interface NuevaDireccion {
  direccion: string;
  indicaciones: string;
  municipioId: string;
}

export interface Direccion extends Omit<NuevaDireccion, 'municipioId'> {
  id: string;
  municipio: Municipio;
}

export type DatosRegistro = { nombre: string; correo: string; contrasena: string } & (
  | { rol: 'comprador' }
  | { rol: 'productor'; finca: string; municipioId: string }
);

export interface MiFinca {
  nombre: string;
  municipio: Municipio;
  estado: 'pendiente' | 'validada' | 'rechazada';
}

/** Error cuyo mensaje se puede mostrar tal cual a la persona. */
export class ErrorCuenta extends Error {}

export interface ServicioCuentas {
  /** Avisa el perfil actual y cada cambio. Devuelve cómo dejar de escuchar. */
  observar(alCambiar: (perfil: Perfil | null) => void, alFallar: () => void): () => void;
  registrar(datos: DatosRegistro): Promise<'sesion' | 'confirmar-correo'>;
  ingresar(correo: string, contrasena: string): Promise<void>;
  salir(): Promise<void>;
  pedirRestablecer(correo: string): Promise<void>;
  cambiarContrasena(nueva: string): Promise<void>;
  guardarPerfil(datos: Pick<Perfil, 'nombre' | 'telefono'>): Promise<void>;
  direcciones(): Promise<Direccion[]>;
  agregarDireccion(datos: NuevaDireccion): Promise<void>;
  quitarDireccion(id: string): Promise<void>;
  miFinca(): Promise<MiFinca | null>;
}

export const MINIMO_CONTRASENA = 8;

/** Solo rutas internas: evita que ?volver= lleve a otro sitio después de ingresar. */
export function rutaSegura(volver: string | null, porDefecto: string) {
  return volver && /^\/(?![/\\])[^\\\s]*$/.test(volver) ? volver : porDefecto;
}

/** A dónde llega cada rol cuando ingresa sin venir de otra página. */
export const inicioDeRol = (rol: Rol) =>
  rol === 'productor' ? '/mi-finca' : rol === 'administrador' ? '/administracion' : '/';
