import { expect, it } from 'vitest';
import { CONTRASENA_DEMO, crearCuentasEjemplo } from '../src/datos/cuentas-ejemplo.ts';
import { inicioDeRol, rutaSegura, type DatosRegistro, type Perfil } from '../src/dominio/cuentas.ts';

it('cuentas de demostración: registro, ingreso, perfil, direcciones y salida', async () => {
  const c = crearCuentasEjemplo();
  const vistos: (Perfil | null)[] = [];
  c.observar(
    (p) => vistos.push(p),
    () => {},
  );
  const ver = () => vistos.at(-1) ?? null;
  expect(ver()).toBeNull();

  await expect(c.ingresar('comprador@ejemplo.com', 'mala')).rejects.toThrow('no coinciden');
  await c.ingresar(' Comprador@ejemplo.com ', CONTRASENA_DEMO);
  expect(ver()?.rol).toBe('comprador');

  await c.guardarPerfil({ nombre: 'Nueva', telefono: '300' });
  expect(ver()?.nombre).toBe('Nueva');
  await c.agregarDireccion({ direccion: 'Calle 1', indicaciones: '', municipioId: 'tulua' });
  const [primera] = await c.direcciones();
  await c.quitarDireccion(primera?.id ?? '');
  expect((await c.direcciones()).map((d) => d.direccion)).toEqual(['Calle 1']);

  await c.salir();
  expect(ver()).toBeNull();
  await expect(c.direcciones()).rejects.toThrow('Ingresa');

  const datos: DatosRegistro = {
    nombre: 'Prueba', correo: 'p@ejemplo.com', contrasena: '12345678', rol: 'productor', finca: 'Finca', municipioId: 'tulua',
  };
  expect(await c.registrar(datos)).toBe('sesion');
  expect((await c.miFinca())?.estado).toBe('pendiente');
  await expect(c.registrar(datos)).rejects.toThrow('Ya existe');
});

it('después de ingresar solo se vuelve a rutas internas', () => {
  expect(rutaSegura('/carrito', '/')).toBe('/carrito');
  for (const mala of [null, '', 'https://x.co', '//x.co', '/\\x.co', 'javascript:alert(1)', '/a b'])
    expect(rutaSegura(mala, '/')).toBe('/');
  expect(inicioDeRol('productor')).toBe('/mi-finca');
});
