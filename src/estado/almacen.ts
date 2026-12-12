/** localStorage puede estar bloqueado o lleno: en ese caso la app sigue, solo que no recuerda. */
export function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

export function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // sin almacenamiento: no hay nada que hacer
  }
}
