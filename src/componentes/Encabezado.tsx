import {
  ArrowLeft,
  BookOpen,
  CircleQuestionMark,
  Languages,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Store,
  Tractor,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { Clave } from '../dominio/idioma.ts';
import { menuPorRol, opcionActiva, puedeComprar, type IconoMenu } from '../dominio/menu.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useIdioma } from '../estado/idioma.tsx';
import { useMunicipio } from '../estado/municipio.tsx';
import { useSesion } from '../estado/sesion.tsx';
import { Logo } from './Logo.tsx';

const ICONOS: Record<IconoMenu, LucideIcon> = {
  productos: ShoppingBasket,
  productores: Users,
  pedidos: Package,
  finca: Tractor,
  administracion: ShieldCheck,
  cuenta: UserRound,
  ayuda: CircleQuestionMark,
};

/** En móvil, las páginas de detalle cambian el encabezado verde por una barra para volver. */
function volverDesde(ruta: string): { a: string; texto: Clave } | null {
  if (ruta.startsWith('/productos/')) return { a: '/productos', texto: 'menu.productos' };
  if (ruta.startsWith('/productores/')) return { a: '/productores', texto: 'menu.productores' };
  if (ruta.startsWith('/ayuda/')) return { a: '/ayuda', texto: 'encabezado.ayudaCompleta' };
  return null;
}

// En inicio el buscador está en la portada.
const conBuscador = (ruta: string) => /^\/(productos|productores)(\/|$)/.test(ruta);

function BotonCarrito({ className }: { className: string }) {
  const { lineas, abrirPanel } = useCarrito();
  const { tn } = useIdioma();
  const n = lineas.length;
  return (
    <button
      type="button"
      onClick={abrirPanel}
      aria-haspopup="dialog"
      aria-label={tn('encabezado.carrito', n)}
      className={`relative grid size-11 shrink-0 place-items-center rounded-full ${className}`}
    >
      <ShoppingCart aria-hidden="true" className="size-6" />
      {n > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full border border-fondo bg-ambar px-1 text-etiqueta font-semibold text-fuerte">
          {n}
        </span>
      )}
    </button>
  );
}

export function Buscador({ grande = false }: { grande?: boolean }) {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const campo = useRef<HTMLInputElement>(null);
  const { t } = useIdioma();
  const q = params.get('q') ?? '';

  useEffect(() => {
    if (campo.current) campo.current.value = q;
  }, [q]);

  function buscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const texto = campo.current?.value.trim() ?? '';
    // Los filtros solo se conservan si ya estaba en el catálogo.
    const nuevos = new URLSearchParams(pathname === '/productos' ? params : undefined);
    if (texto) nuevos.set('q', texto);
    else nuevos.delete('q');
    void navegar({ pathname: '/productos', search: nuevos.toString() });
  }

  return (
    <form role="search" onSubmit={buscar} className="relative w-full">
      <input
        ref={campo}
        type="search"
        defaultValue={q}
        aria-label={t('buscador.texto')}
        placeholder={t('buscador.texto')}
        enterKeyHint="search"
        className={`campo rounded-full border-fondo pl-5 text-fuerte ${grande ? 'min-h-15 pr-16 shadow-alta sm:pr-36 sm:pl-7' : 'pr-14'}`}
      />
      <button
        type="submit"
        aria-label={t('buscador.boton')}
        className={`absolute flex items-center justify-center gap-2 rounded-full bg-marca font-titulo font-medium text-fondo hover:bg-profundo focus-visible:outline-profundo! ${
          grande ? 'top-1.5 right-1.5 h-12 min-w-12 sm:px-6' : 'top-0.5 right-0.5 size-11'
        }`}
      >
        <Search aria-hidden="true" className="size-5" />
        {grande && <span className="hidden sm:inline">{t('buscador.boton')}</span>}
      </button>
    </form>
  );
}

function Zona() {
  const { resultado } = useMunicipio();
  const { t } = useIdioma();
  const zona = resultado && resultado.tipo !== 'desconocido' ? resultado.zona : null;
  return (
    <Link
      to="/ayuda/entregas"
      className="hidden min-h-11 items-center gap-2 rounded-full px-2 text-apoyo hover:bg-profundo lg:flex"
    >
      <MapPin aria-hidden="true" className="size-5 shrink-0" />
      <span>
        {zona
          ? t(resultado?.tipo === 'cubierto' ? 'encabezado.entregarEn' : 'encabezado.sinEntregaEn')
          : t('encabezado.dondeEntregamos')}
        <span className="block font-semibold">{zona?.nombre ?? t('encabezado.eligeMunicipio')}</span>
      </span>
    </Link>
  );
}

/** En inicio el encabezado va sobre la foto hasta que se baja por la página. */
function useSobreFoto() {
  const { pathname } = useLocation();
  const [arriba, setArriba] = useState(true);
  useEffect(() => {
    const medir = () => setArriba(window.scrollY < 80);
    medir();
    window.addEventListener('scroll', medir, { passive: true });
    return () => window.removeEventListener('scroll', medir);
  }, []);
  return pathname === '/' && arriba;
}

function MenuPrincipal({ enLinea }: { enLinea: boolean }) {
  const { pathname } = useLocation();
  const { rol } = useSesion();
  const { t } = useIdioma();
  const color = (activa: boolean) => {
    if (enLinea)
      return `${activa ? 'font-semibold text-marca md:border-fondo' : 'font-medium text-debil md:border-transparent md:hover:border-fondo/60'} md:text-fondo md:focus-visible:outline-fondo`;
    return activa
      ? 'font-semibold text-marca md:border-marca'
      : 'font-medium text-debil hover:text-fuerte md:border-fondo md:hover:border-trazo-debil';
  };
  // El menú por rol tiene cinco opciones; esta sexta solo cabe en pantallas grandes (en móvil está en Ayuda).
  const opciones = [
    ...menuPorRol(rol).map((o) => ({
      ...o,
      corto: t(`menu.${o.icono}`),
      Icono: ICONOS[o.icono],
      activa: opcionActiva(o, pathname),
      soloGrande: false,
    })),
    {
      ruta: '/documentacion',
      corto: t('menu.documentacion'),
      Icono: BookOpen,
      activa: pathname === '/documentacion',
      soloGrande: true,
    },
  ];
  return (
    <nav
      aria-label={t('menu.principal')}
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-trazo-debil bg-fondo pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:pb-0 ${
        enLinea ? 'md:order-last md:w-full md:bg-transparent lg:not-amplio:order-none lg:not-amplio:w-auto' : 'md:border-b'
      }`}
    >
      <ul className="mx-auto flex max-w-7xl md:flex-wrap md:justify-center">
        {opciones.map(({ ruta, corto, Icono, activa, soloGrande }) => (
            <li key={ruta} className={`min-w-0 flex-1 md:w-23 md:flex-none ${soloGrande ? 'max-md:hidden' : ''}`}>
              <Link
                to={ruta}
                aria-current={activa ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-etiqueta max-md:amplio:text-[min(0.75rem,3.75vw)] md:min-h-14 md:border-b-[3px] md:pt-[3px] ${color(activa)}`}
              >
                <span
                  className={`grid h-7 w-12 max-w-full place-items-center rounded-full md:h-6 ${activa ? 'bg-verde-claro md:bg-transparent' : ''}`}
                >
                  <Icono aria-hidden="true" className="size-5" />
                </span>
                <span className="sin-espaciar">{corto}</span>
              </Link>
            </li>
        ))}
      </ul>
    </nav>
  );
}

/** Cambia entre español e inglés. El idioma queda guardado en este navegador. */
function SelectorIdioma() {
  const { idioma, cambiar, t } = useIdioma();
  return (
    <button
      type="button"
      onClick={() => cambiar(idioma === 'es' ? 'en' : 'es')}
      aria-label={t('idioma.cambiar')}
      title={t('idioma.cambiar')}
      className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-1 text-apoyo font-semibold hover:bg-profundo sm:px-3"
    >
      <Languages aria-hidden="true" className="hidden size-5 sm:block" />
      {t('idioma.corto')}
    </button>
  );
}

export function Encabezado() {
  const { pathname } = useLocation();
  const { rol } = useSesion();
  const { t } = useIdioma();
  const volver = volverDesde(pathname);
  const compra = puedeComprar(rol);
  const sobreFoto = useSobreFoto();
  const inicio = pathname === '/';

  return (
    <div
      className={`z-20 amplio:static ${inicio ? 'absolute inset-x-0 top-0 md:fixed' : 'md:sticky md:top-0'} ${sobreFoto ? '' : 'md:shadow-suave'}`}
    >
      {volver && (
        <header className="flex flex-wrap items-center justify-between border-b border-trazo-debil px-4 py-2 md:hidden">
          <Link to={volver.a} className="inline-flex min-h-11 items-center gap-3 font-titulo font-medium">
            <ArrowLeft aria-hidden="true" className="size-6" />
            {t(volver.texto)}
          </Link>
          {compra && <BotonCarrito className="text-fuerte" />}
        </header>
      )}
      <header className={`sobre-verde text-fondo transition-colors ${sobreFoto ? 'amplio:bg-marca' : 'bg-marca'} ${volver ? 'hidden md:block' : ''}`}>
        <div
          className={`contenedor flex flex-wrap items-center justify-between gap-x-4 py-3 ${
            inicio
              ? 'lg:not-amplio:grid lg:not-amplio:grid-cols-[1fr_auto_1fr] lg:not-amplio:py-1.5'
              : `gap-y-3 ${conBuscador(pathname) ? 'lg:not-amplio:grid lg:not-amplio:grid-cols-[1fr_minmax(0,30rem)_1fr]' : ''}`
          }`}
        >
          <Link to="/" aria-label={t('encabezado.inicio')} className="justify-self-start rounded-lg">
            <Logo />
          </Link>
          {conBuscador(pathname) && (
            <div className="order-last w-full md:order-none md:w-auto md:max-w-xl md:flex-1 lg:not-amplio:w-full md:amplio:order-last md:amplio:w-full md:amplio:max-w-none md:amplio:flex-none">
              <Buscador />
            </div>
          )}
          {inicio && <MenuPrincipal enLinea />}
          <div className="flex items-center gap-1 justify-self-end sm:gap-2">
            {!inicio && <Zona />}
            <SelectorIdioma />
            {inicio && rol === 'visitante' && (
              <Link
                to="/registro?rol=productor"
                aria-label={t('encabezado.vender')}
                title={t('encabezado.vender')}
                className="grid size-11 place-items-center rounded-full hover:bg-profundo"
              >
                <Store aria-hidden="true" className="size-6" />
              </Link>
            )}
            {compra && <BotonCarrito className="text-fondo hover:bg-profundo" />}
          </div>
        </div>
      </header>
      {!inicio && <MenuPrincipal enLinea={false} />}
    </div>
  );
}
