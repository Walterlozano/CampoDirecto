import { ArrowUp, MapPin, ShoppingCart } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useProductos } from '../datos/consultas.ts';
import { usaDatosDeEjemplo } from '../datos/repositorio.ts';
import { resumirCarrito } from '../dominio/carrito.ts';
import { formatoPrecio } from '../dominio/formato.ts';
import { puedeComprar } from '../dominio/menu.ts';
import { CATEGORIAS, ETIQUETA_CATEGORIA } from '../dominio/tipos.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useSesion } from '../estado/sesion.tsx';
import { BotonAccesibilidad, PanelAccesibilidad } from './Accesibilidad.tsx';
import { Encabezado } from './Encabezado.tsx';
import { Logo } from './Logo.tsx';
import { PanelCarrito } from './PanelCarrito.tsx';

function Aviso() {
  const { aviso, abrirPanel } = useCarrito();
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-40 z-30 flex justify-center md:inset-x-auto md:right-6 md:bottom-6"
    >
      {aviso && (
        <div
          key={aviso.id}
          className="pointer-events-auto flex animate-entrar flex-wrap items-center gap-x-4 rounded-2xl bg-fuerte px-5 py-2 text-fondo shadow-alta"
        >
          <p>{aviso.texto}</p>
          <button
            type="button"
            onClick={abrirPanel}
            className="min-h-11 font-medium underline underline-offset-4 focus-visible:outline-fondo"
          >
            Ver carrito
          </button>
        </div>
      )}
    </div>
  );
}

/** Móvil: el total siempre a la vista mientras se explora. */
function BarraCarrito() {
  const { pathname } = useLocation();
  const { lineas, abrirPanel } = useCarrito();
  const productos = useProductos();
  const explora = pathname === '/' || pathname === '/productos' || pathname.startsWith('/productores');
  if (!explora || lineas.length === 0 || !productos.data) return null;
  const { grupos, total } = resumirCarrito(lineas, productos.data);
  const n = grupos.reduce((s, g) => s + g.lineas.length, 0);
  if (n === 0) return null;
  return (
    <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:hidden">
      <button
        type="button"
        onClick={abrirPanel}
        aria-haspopup="dialog"
        className="sin-espaciar flex min-h-14 w-full flex-wrap items-center gap-x-3 rounded-full bg-profundo px-5 text-fondo shadow-alta amplio:rounded-3xl amplio:py-1"
      >
        <ShoppingCart aria-hidden="true" className="size-5" />
        <span className="text-apoyo">
          {n} {n === 1 ? 'producto' : 'productos'}
        </span>
        <span className="ml-auto font-titulo font-semibold">{formatoPrecio(total)}</span>
        <span className="text-apoyo font-medium underline underline-offset-4">Ver carrito</span>
      </button>
    </div>
  );
}

function ColumnaPie({ titulo, enlaces }: { titulo: string; enlaces: [ruta: string, texto: string][] }) {
  return (
    <nav aria-label={titulo}>
      <h2 className="text-apoyo font-semibold text-verde-claro">{titulo}</h2>
      <ul className="mt-2">
        {enlaces.map(([ruta, texto]) => (
          <li key={ruta}>
            <Link
              to={ruta}
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline md:min-h-9"
            >
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PieDePagina() {
  const { perfil } = useSesion();
  return (
    <footer className="sobre-verde relative isolate mt-14 bg-profundo text-fondo md:mt-24">
      <div className="relative h-44 overflow-hidden sm:h-60 lg:h-80">
        <img src="/valle.png" alt="" loading="lazy" className="size-full object-cover object-[50%_35%]" />
        <div className="absolute inset-0 bg-linear-to-b from-transparent from-40% to-profundo" />
      </div>

      <div className="contenedor grid gap-x-8 gap-y-10 pt-4 pb-10 sm:grid-cols-3 md:pb-14 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:pt-2">
        <div className="sm:col-span-3 lg:col-span-1">
          <Link to="/" aria-label="CampoDirecto, inicio" className="inline-flex min-h-11 items-center rounded-lg">
            <Logo />
          </Link>
          <p className="mt-3 max-w-xs font-titulo text-h4 font-medium text-balance">
            Del surco a tu mesa, sin intermediarios.
          </p>
          <p className="mt-3 flex items-center gap-2 text-apoyo">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            Valle del Cauca, Colombia
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 max-sm:amplio:grid-cols-1 sm:contents">
          <ColumnaPie
            titulo="Comprar"
            enlaces={[
              ...CATEGORIAS.map((c): [string, string] => [`/productos?categoria=${c}`, ETIQUETA_CATEGORIA[c]]),
              ['/productores', 'Productores'],
            ]}
          />
          <ColumnaPie
            titulo="Ayuda"
            enlaces={[
              ['/ayuda/entregas', 'Entregas y cobertura'],
              ['/ayuda', 'Ayuda e información'],
              ['/accesibilidad', 'Accesibilidad'],
              ['/documentacion', 'Documentación'],
              ['/estado', 'Estado del servicio'],
            ]}
          />
          <ColumnaPie
            titulo="Tu cuenta"
            enlaces={
              perfil
                ? [['/cuenta', 'Mi cuenta']]
                : [
                    ['/ingresar', 'Ingresar'],
                    ['/registro', 'Crear cuenta'],
                    ['/registro?rol=productor', 'Vender mi cosecha'],
                  ]
            }
          />
        </div>
      </div>

      {/* El espacio inferior deja libres las barras fijas y el botón de accesibilidad. */}
      <div className="contenedor pb-48 md:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-fondo/25 pt-5 text-apoyo">
          <div>
            <p>Proyecto Integrador I · Universidad del Valle, sede Tuluá.</p>
            {usaDatosDeEjemplo && <p>Los productos, fincas, precios y horarios son datos de ejemplo.</p>}
          </div>
          <a
            href="#contenido"
            className="inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline"
          >
            Volver arriba
            <ArrowUp aria-hidden="true" className="size-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}

export function Disposicion() {
  const { pathname } = useLocation();
  const { rol } = useSesion();
  const principal = useRef<HTMLElement>(null);
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    window.scrollTo(0, 0);
    principal.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:bg-fondo focus:p-3 focus:text-marca"
      >
        Saltar al contenido
      </a>
      <BotonAccesibilidad />
      <Encabezado />
      <main
        ref={principal}
        id="contenido"
        tabIndex={-1}
        className={pathname === '/' ? 'flex-1' : 'contenedor flex-1 pt-5 md:pt-8'}
      >
        <Outlet />
      </main>
      <PieDePagina />
      <PanelAccesibilidad />
      {puedeComprar(rol) && (
        <>
          <BarraCarrito />
          <PanelCarrito />
          <Aviso />
        </>
      )}
    </div>
  );
}
