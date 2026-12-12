import { isAuthError, type SupabaseClient, type User } from '@supabase/supabase-js';
import { ErrorCuenta, MINIMO_CONTRASENA, type Direccion, type MiFinca, type Perfil, type ServicioCuentas } from '../dominio/cuentas.ts';

const MENSAJES: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no coinciden.',
  email_not_confirmed: 'Primero confirma tu correo con el enlace que te enviamos.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Intenta ingresar.',
  email_exists: 'Ya existe una cuenta con ese correo. Intenta ingresar.',
  email_address_invalid: 'Ese correo no es válido.',
  weak_password: `Usa una contraseña más segura, de al menos ${MINIMO_CONTRASENA} caracteres.`,
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  over_email_send_rate_limit: 'Enviamos demasiados correos. Espera unos minutos e inténtalo de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
};

function traducir(error: unknown): ErrorCuenta {
  const codigo = isAuthError(error) ? error.code : undefined;
  return new ErrorCuenta(
    (codigo && MENSAJES[codigo]) || 'No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.',
    { cause: error },
  );
}

function revisar(error: unknown) {
  if (error) throw traducir(error);
}

export function crearCuentasSupabase(bd: SupabaseClient): ServicioCuentas {
  async function leerPerfil(usuario: User): Promise<Perfil> {
    const { data, error } = await bd
      .from('perfiles')
      .select('nombre, telefono, rol')
      .eq('id', usuario.id)
      .single()
      .overrideTypes<Pick<Perfil, 'nombre' | 'telefono' | 'rol'>, { merge: false }>();
    if (error) throw error;
    return { ...data, id: usuario.id, correo: usuario.email ?? '' };
  }

  async function usuarioActual() {
    const { data, error } = await bd.auth.getUser();
    if (error) throw traducir(error);
    return data.user;
  }

  let refrescar = () => {};

  return {
    observar(alCambiar, alFallar) {
      let turno = 0;
      const atender = (usuario: User | null) => {
        const mio = ++turno;
        if (!usuario) return alCambiar(null);
        leerPerfil(usuario).then(
          (perfil) => mio === turno && alCambiar(perfil),
          () => mio === turno && alFallar(),
        );
      };
      refrescar = () => {
        void bd.auth.getSession().then(({ data }) => atender(data.session?.user ?? null));
      };
      const { data } = bd.auth.onAuthStateChange((evento, sesion) => {
        if (evento === 'TOKEN_REFRESHED') return;
        // Fuera del callback: consultar dentro bloquea el cliente de Supabase.
        setTimeout(() => atender(sesion?.user ?? null), 0);
      });
      return () => {
        turno++;
        refrescar = () => {};
        data.subscription.unsubscribe();
      };
    },

    async registrar(datos) {
      const { data, error } = await bd.auth.signUp({
        email: datos.correo,
        password: datos.contrasena,
        options: {
          emailRedirectTo: `${location.origin}/cuenta`,
          data: {
            nombre: datos.nombre,
            rol: datos.rol,
            ...(datos.rol === 'productor' && { finca: datos.finca, municipio: datos.municipioId }),
          },
        },
      });
      revisar(error);
      return data.session ? 'sesion' : 'confirmar-correo';
    },
    async ingresar(correo, contrasena) {
      revisar((await bd.auth.signInWithPassword({ email: correo, password: contrasena })).error);
    },
    async salir() {
      revisar((await bd.auth.signOut({ scope: 'local' })).error);
    },
    async pedirRestablecer(correo) {
      const { error } = await bd.auth.resetPasswordForEmail(correo, { redirectTo: `${location.origin}/restablecer` });
      revisar(error);
    },
    async cambiarContrasena(nueva) {
      revisar((await bd.auth.updateUser({ password: nueva })).error);
    },
    async guardarPerfil(datos) {
      const usuario = await usuarioActual();
      const { error } = await bd
        .from('perfiles')
        .update({ nombre: datos.nombre, telefono: datos.telefono })
        .eq('id', usuario.id)
        .select('id')
        .single();
      revisar(error);
      refrescar();
    },
    async direcciones() {
      const { data, error } = await bd
        .from('direcciones')
        .select('id, direccion, indicaciones, municipio:municipios!inner(id, nombre)')
        .order('creado_en')
        .overrideTypes<Direccion[], { merge: false }>();
      if (error) throw traducir(error);
      return data;
    },
    async agregarDireccion({ direccion, indicaciones, municipioId }) {
      revisar((await bd.from('direcciones').insert({ direccion, indicaciones, municipio_id: municipioId })).error);
    },
    async quitarDireccion(id) {
      revisar((await bd.from('direcciones').delete().eq('id', id)).error);
    },
    async miFinca() {
      const { data, error } = await bd
        .from('fincas_propietarios')
        .select('finca:fincas!inner(nombre, estado, municipio:municipios!inner(id, nombre))')
        .maybeSingle()
        .overrideTypes<{ finca: MiFinca }, { merge: false }>();
      if (error) throw traducir(error);
      return data?.finca ?? null;
    },
  };
}
