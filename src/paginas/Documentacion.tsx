import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Isotipo, TRAZO_BROTE } from '../componentes/Logo.tsx';

const EQUIPO = ['Walter Lozano', 'Nicolle López Colonia', 'Juan Fernando Jimenez Garcia', 'Daniel Antonio Hoyos'];

const INDICE = [
  ['resumen', 'Resumen'],
  ['tipografia', '1. Tipografía'],
  ['color', '2. Color'],
  ['logo', '3. Logo y eslogan'],
  ['accesibilidad', '4. Accesibilidad'],
  ['normatividad', '5. Normatividad'],
  ['pantallas', '6. Pantallas'],
  ['justificacion', '7. Justificación'],
  ['cambios', 'Del documento a la web'],
  ['referencias', 'Referencias'],
] as const;

const OPCIONES = [
  ['Poppins', 'Buena en tamaños medianos y grandes', 'Excelente: pesos bien diferenciados', 'Amable y moderna; cercana sin perder seriedad', 'Primaria'],
  ['Inter', 'Excelente en tamaños pequeños; números claros', 'Muy buena', 'Neutral; no compite con las fotos', 'Secundaria'],
  ['Montserrat', 'Buena, pero ancha en el celular', 'Buena', 'Más corporativa y menos cálida', 'Descartada'],
  ['Nunito', 'Muy buena, redondeada', 'Regular: pocos pesos marcados', 'Muy infantil para compras y pedidos', 'Descartada'],
  ['Lora (serif)', 'Menos nítida en etiquetas pequeñas', 'Buena en títulos', 'Evoca tradición, pero la interfaz es funcional', 'Descartada'],
];

const ESCALA = [
  ['Heading 1', '40 / 48 px', 'Poppins Bold', 'Título de página en escritorio', 'font-titulo text-h1 font-bold'],
  ['Heading 2', '32 / 40 px', 'Poppins SemiBold', 'Nombre del producto en la ficha', 'font-titulo text-h2 font-semibold'],
  ['Heading 3', '24 / 32 px', 'Poppins Medium / SemiBold', 'Número de pedido, precios, Mi finca', 'font-titulo text-h3 font-semibold'],
  ['Heading 4', '20 / 28 px', 'Poppins Medium', 'Títulos de sección, estado del pedido', 'font-titulo text-h4 font-medium'],
  ['Cuerpo', '16 / 24 px', 'Inter Regular y Medium', 'Descripciones, campos y botones', 'text-cuerpo'],
  ['Apoyo', '14 / 20 px', 'Inter Regular', 'Finca de origen, fechas y ayudas', 'text-apoyo'],
  ['Etiqueta', '12 / 16 px', 'Inter Medium / SemiBold', 'Menú e insignias', 'text-etiqueta font-medium'],
] as const;

const PALETA = [
  ['Marca (verde campo)', '#2F6B3A', '131, 56, 42', 'Botones, enlaces, íconos activos'],
  ['Verde profundo', '#1F4D2B', '136, 60, 30', 'Estado presionado y texto sobre verde claro'],
  ['Texto fuerte', '#1F2A22', '136, 26, 16', 'Títulos, etiquetas y cuerpo'],
  ['Texto débil', '#55625A', '143, 13, 38', 'Texto secundario y ayudas'],
  ['Trazo fuerte', '#76837B', '143, 10, 51', 'Bordes de campos e íconos'],
  ['Trazo débil', '#DCE4DE', '135, 4, 89', 'Divisores y bordes de tarjetas'],
  ['Relleno', '#F4F8F2', '100, 2, 97', 'Fondo de tarjetas y secciones'],
  ['Fondo', '#FFFFFF', '0, 0, 100', 'Fondo de las pantallas'],
  ['Acento cosecha (ámbar)', '#E8A317', '40, 90, 91', 'Insignias y estado "En camino"'],
  ['Error', '#B3261E', '3, 83, 70', 'Mensajes de error y rechazos'],
] as const;

const REPARTO = [
  ['60 %', 'Neutros claros', 'Fondo y relleno', '#F4F8F2'],
  ['30 %', 'Verde', 'Encabezados, botones y enlaces', '#2F6B3A'],
  ['10 %', 'Ámbar', 'Insignias y contador del carrito', '#E8A317'],
] as const;

export const CONTRASTES = [
  ['Texto fuerte', '#1F2A22', 'Fondo', '#FFFFFF', 4.5, 14.87],
  ['Texto fuerte', '#1F2A22', 'Relleno', '#F4F8F2', 4.5, 13.84],
  ['Texto débil', '#55625A', 'Fondo', '#FFFFFF', 4.5, 6.4],
  ['Texto débil', '#55625A', 'Relleno', '#F4F8F2', 4.5, 5.96],
  ['Blanco', '#FFFFFF', 'Marca (botón)', '#2F6B3A', 4.5, 6.39],
  ['Marca (enlace)', '#2F6B3A', 'Fondo', '#FFFFFF', 4.5, 6.39],
  ['Marca (enlace)', '#2F6B3A', 'Relleno', '#F4F8F2', 4.5, 5.95],
  ['Texto fuerte', '#1F2A22', 'Ámbar (insignia)', '#E8A317', 4.5, 6.85],
  ['Ámbar oscuro', '#6B4200', 'Ámbar claro', '#FFF3D6', 4.5, 7.92],
  ['Verde profundo', '#1F4D2B', 'Verde claro', '#E3EEE1', 4.5, 8.16],
  ['Error', '#B3261E', 'Fondo', '#FFFFFF', 4.5, 6.54],
  ['Trazo fuerte', '#76837B', 'Fondo', '#FFFFFF', 3, 3.96],
  ['Trazo fuerte', '#76837B', 'Relleno', '#F4F8F2', 3, 3.69],
] as const;

const PANTALLAS = [
  { nombre: 'Inicio', inventario: 'Catálogo, búsqueda y filtros, carrito, cobertura', decision: 'Buscador siempre visible, carrito con insignia ámbar y precio en Poppins Bold.', ruta: '/' },
  { nombre: 'Ficha de producto', inventario: 'Ficha, enlace a la finca, carrito, cobertura', decision: 'Nombre, precio y finca marcan el orden de lectura. Un único botón primario.', ruta: '/productos/tomate-chonto' },
  { nombre: 'Seguimiento de pedido', inventario: 'Seguimiento de pedido', decision: 'Estado actual en ámbar claro y tres símbolos distintos: hecho, actual y pendiente.', ruta: null },
  { nombre: 'Panel del productor', inventario: 'Pedidos recibidos, gestión de catálogo', decision: '"Mi finca" en el menú: los pedidos recibidos pasan de tres a dos clics.', ruta: null },
] as const;

const PRINCIPIOS = [
  ['Jerarquía visual', 'El tamaño, el peso y el color guían el orden de lectura (Lupton, 2010).'],
  ['Gestalt', 'Proximidad en cada tarjeta, semejanza entre botones y cierre en las tarjetas con borde.'],
  ['Teoría del color', 'El verde se asocia con naturaleza y confianza; el ámbar, con energía y optimismo (Heller, 2004).'],
  ['Accesibilidad', 'Contraste de texto (1.4.3), de componentes (1.4.11) y uso del color (1.4.1) (W3C, 2018).'],
  ['Consistencia', 'El mismo menú, los mismos componentes y los mismos significados de color.'],
  ['Contexto de uso', 'Celular y aire libre: contraste alto, texto de 16 px y pocos recursos para cargar rápido.'],
];

const USO_LETRA = [
  ['Títulos de todas las páginas', 'Poppins', 'De 20 a 40 px, según el nivel', 'estilos.css'],
  ['Precios', 'Poppins Bold', '20 px en la tarjeta y 24 px en la ficha', 'TarjetaProducto.tsx, FichaProducto.tsx'],
  ['Botones', 'Poppins Medium', '16 px', 'estilos.css'],
  ['Descripciones y formularios', 'Inter', '16 px con interlineado de 1,5', 'estilos.css'],
  ['Finca, municipio y disponibilidad', 'Inter', '14 px', 'TarjetaProducto.tsx'],
  ['Menú e insignias', 'Inter Medium y SemiBold', '12 px, siempre con ícono o forma', 'Encabezado.tsx'],
];

const USO_COLOR = [
  ['Encabezado y botones principales', 'Marca', '#2F6B3A', 'Encabezado.tsx, estilos.css'],
  ['Pie de página y botones al pasar el cursor', 'Verde profundo', '#1F4D2B', 'Disposicion.tsx, estilos.css'],
  ['Contador del carrito', 'Ámbar', '#E8A317', 'Encabezado.tsx'],
  ['Insignia del tipo de cultivo', 'Ámbar claro', '#FFF3D6', 'FichaProducto.tsx'],
  ['Opción activa del menú móvil', 'Verde claro', '#E3EEE1', 'Encabezado.tsx'],
  ['Bordes de los campos', 'Trazo fuerte', '#76837B', 'estilos.css'],
  ['Mensajes de error', 'Error', '#B3261E', 'Estados.tsx'],
] as const;

const USO_LOGO = [
  ['Encabezado', 'Versión sobre verde; lleva al inicio', 'Encabezado.tsx'],
  ['Pie de página', 'Versión sobre verde, con el eslogan', 'Disposicion.tsx'],
  ['Pestaña del navegador', 'Solo el isotipo', 'favicon.svg'],
  ['Ficha de producto', 'Isotipo junto a la finca', 'FichaProducto.tsx'],
  ['Portada', 'Eslogan como título principal', 'Portada.tsx'],
];

const OPCIONES_ACCESIBILIDAD = [
  ['Texto a 125 % o 150 %', 'Baja visión y adultos mayores', '1.4.4 (AA)'],
  ['Alto contraste', 'Baja visión y uso a pleno sol', '1.4.6 (AAA)'],
  ['Más espacio en el texto', 'Dislexia', '1.4.12 (AA)'],
  ['Resaltar enlaces', 'Daltonismo', '1.4.1 (A)'],
  ['Reducir movimiento', 'Mareo con las animaciones', '2.3.3 (AAA)'],
];

const USO_ACCESIBILIDAD = [
  ['Perceptible', 'Contraste de 4,5:1 en textos y 3:1 en controles', '1.4.3 y 1.4.11', 'estilos.css'],
  ['Perceptible', 'Disponible o agotado con ícono y texto', '1.4.1', 'TarjetaProducto.tsx'],
  ['Perceptible', 'Capa oscura sobre la foto de portada', '1.4.3', 'Portada.tsx'],
  ['Operable', 'Compra y paneles con teclado; Esc los cierra', '2.1.1', 'PanelCarrito.tsx, Accesibilidad.tsx'],
  ['Operable', 'Enlace "Saltar al contenido"', '2.4.1', 'Disposicion.tsx'],
  ['Operable', 'Foco con borde de 3 px', '2.4.7', 'estilos.css'],
  ['Operable', 'Botones de 44 px', '2.5.8', 'Cantidad.tsx'],
  ['Comprensible', 'Idioma declarado y campos con etiqueta', '3.1.1 y 3.3.2', 'index.html, Formulario.tsx'],
  ['Robusto', 'Los cambios del carrito y los errores se anuncian', '4.1.3', 'Disposicion.tsx, Estados.tsx'],
];

const LINEA_TIEMPO = [
  ['1990', 'EE. UU.', 'Ley ADA (Americans with Disabilities Act)', 'Prohíbe la discriminación por discapacidad. Hoy es la base de las demandas por sitios web inaccesibles.'],
  ['1997', 'Colombia', 'Ley 361', 'Primera ley colombiana de integración social de las personas con discapacidad.'],
  ['1998', 'EE. UU.', 'Sección 508', 'Las entidades federales deben comprar y usar tecnología accesible. Se actualizó en 2017 y adoptó WCAG 2.0.'],
  ['1999', 'Internacional', 'WCAG 1.0', 'Primera versión de las pautas del W3C.'],
  ['2008', 'Internacional', 'WCAG 2.0', 'Introduce los cuatro principios (perceptible, operable, comprensible y robusto).'],
  ['2009', 'Colombia', 'Ley 1346', 'Colombia adopta la Convención de la ONU sobre los derechos de las personas con discapacidad.'],
  ['2011', 'Colombia', 'NTC 5854', 'Norma técnica colombiana de accesibilidad web, basada en WCAG 2.0.'],
  ['2012', 'Internacional', 'ISO/IEC 40500', 'WCAG 2.0 se vuelve norma ISO.'],
  ['2013', 'Colombia', 'Ley 1618', 'Garantiza los derechos de las personas con discapacidad, incluido el acceso a la información y las TIC.'],
  ['2016', 'Unión Europea', 'Directiva 2016/2102', 'Sitios y apps del sector público deben ser accesibles.'],
  ['2018', 'Internacional', 'WCAG 2.1', 'Suma criterios para celular, baja visión y discapacidad cognitiva.'],
  ['2020', 'Colombia', 'Resolución 1519 (MinTIC)', 'Exige WCAG 2.1 nivel AA a las entidades públicas desde el 1 de enero de 2022.'],
  ['2023', 'Internacional', 'WCAG 2.2', 'Suma criterios como el tamaño mínimo de los botones (2.5.8).'],
  ['2024', 'EE. UU.', 'Regla ADA Título II', 'Exige WCAG 2.1 AA a gobiernos estatales y locales. La fecha se movió a abril de 2027 para los de 50.000 habitantes o más.'],
  ['2025', 'Unión Europea', 'Acta Europea de Accesibilidad', 'Desde el 28 de junio de 2025 alcanza a tiendas en línea, bancos y otros servicios privados.'],
] as const;

const NORMAS = [
  ['Colombia', 'Resolución 1519 de 2020 (MinTIC), Ley 1618 de 2013, NTC 5854', 'Entidades públicas y sus sitios web', 'WCAG 2.1 AA'],
  ['Estados Unidos', 'ADA (1990), Sección 508 (1998)', 'Gobiernos, entidades federales y, por demandas, empresas con tiendas en línea', 'WCAG 2.1 AA'],
  ['Unión Europea', 'Acta Europea de Accesibilidad, norma EN 301 549', 'Comercio electrónico, bancos, transporte y otros servicios', 'EN 301 549, que se apoya en WCAG'],
  ['Internacional', 'WCAG del W3C, ISO/IEC 40500', 'Referencia técnica que casi todas las leyes citan', 'WCAG 2.2'],
];

const NORMAS_CAMPODIRECTO = [
  ['Colombia', 'CampoDirecto es privado, así que la Resolución 1519 no lo obliga, pero es la referencia local y la que usarían sus clientes públicos.'],
  ['Estados Unidos', 'Si vendiera a clientes de EE. UU., podría recibir demandas por la ADA aunque sea privado.'],
  ['Unión Europea', 'Una tienda en línea que venda a países de la UE entra en el Acta Europea.'],
  ['Meta del equipo', 'Cumplir WCAG 2.2 AA cubre a la vez las tres normas anteriores, que piden 2.1 AA.'],
];

const CAMBIOS = [
  ['Encabezado verde en el inicio', 'Sobre la foto es transparente; al bajar se vuelve verde. En las demás páginas sigue verde.'],
  ['Cinco secciones en el menú', 'Se mantienen las cinco. En pantallas grandes se suma esta pestaña, porque documenta el proyecto.'],
  ['Nombres completos en el menú', 'También en escritorio usa nombres cortos con ícono: Pedidos y Ayuda.'],
  ['Tarjeta "¿Entregamos en tu zona?"', 'En el inicio es la pestaña "Ver si llega a mi zona".'],
  ['Diez roles de color y tres tonos de apoyo', 'Se agregó tierra claro (#F3E9DC) para los tubérculos y una paleta de alto contraste opcional.'],
  ['Precio de 22 px en la tarjeta', 'Se usa 20 px para respetar la escala.'],
  ['Accesibilidad con WCAG 2.1', 'La meta de la web es WCAG 2.2, nivel AA.'],
  ['Seguimiento y panel del productor', 'El seguimiento está en "Pedidos" y el panel en "Mi finca", con pestañas de pedidos y productos.'],
  ['Validación de productores', 'El administrador valida o rechaza las fincas nuevas en "Administración"; solo las validadas venden.'],
];

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="flex scroll-mt-16 flex-col gap-5">
      <h2 id={`${id}-titulo`} className="text-h3 font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Tabla({ titulo, columnas, children }: { titulo: string; columnas: string[]; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="region"
      aria-labelledby={id}
      tabIndex={0}
      className="relative overflow-x-auto rounded-2xl border border-trazo-debil bg-fondo"
    >
      <table className="w-full min-w-160 border-collapse text-left text-apoyo">
        <caption id={id} className="px-4 py-3 text-left font-medium">
          {titulo}
        </caption>
        <thead className="bg-profundo text-fondo">
          <tr>
            {columnas.map((c) => (
              <th key={c} scope="col" className="px-4 py-3 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-trazo-debil [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:font-semibold">
          {children}
        </tbody>
      </table>
    </div>
  );
}

function Filas({ filas }: { filas: string[][] }) {
  return filas.map(([primera, ...celdas]) => (
    <tr key={[primera, ...celdas].join()}>
      <th scope="row">{primera}</th>
      {celdas.map((c) => (
        <td key={c}>{c}</td>
      ))}
    </tr>
  ));
}

function EnLaWeb({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-3xl bg-relleno p-4 md:p-6">
      <h3 className="text-h4 font-medium text-marca">Así se aplica en la web</h3>
      {children}
    </div>
  );
}

function Muestra({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-4 shrink-0 rounded border border-trazo-fuerte align-[-3px]"
      style={{ backgroundColor: hex }}
    />
  );
}

const razon = (n: number) => `${n.toLocaleString('es-CO', { maximumFractionDigits: 2 })}:1`;

export function Documentacion() {
  return (
    <div className="flex flex-col gap-10">
      <title>Documentación | CampoDirecto</title>

      <div className="sobre-verde rounded-3xl bg-profundo p-6 text-fondo md:p-12">
        <p className="text-apoyo font-semibold text-verde-claro">Documentación del proyecto</p>
        <h1 className="mt-2 max-w-3xl text-h2 font-bold md:text-h1">Tipografía, color e identidad visual</h1>
        <p className="mt-4 max-w-2xl">
          Por qué CampoDirecto se ve así: las decisiones de diseño del equipo y cómo se aplicaron en esta página.
        </p>
        <p className="mt-5 text-apoyo">{EQUIPO.join(' · ')}</p>
        <p className="mt-1 text-apoyo">
          Proyecto Integrador I · Ingeniería de Sistemas, Universidad del Valle, sede Tuluá · 21 de noviembre de 2026
        </p>
      </div>

      <div className="grid items-start gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="Contenido" className="lg:sticky lg:top-40">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-trazo-debil">
            {INDICE.map(([id, texto]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-trazo-fuerte px-4 text-apoyo font-medium hover:bg-verde-claro lg:w-full lg:rounded-none lg:rounded-r-xl lg:border-0"
                >
                  {texto}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-14">
          <Seccion id="resumen" titulo="Resumen">
            <p className="max-w-3xl">
              CampoDirecto conecta a productores agrícolas del Valle del Cauca con familias, restaurantes y tiendas de
              barrio. Su diseño parte de la arquitectura de información: cinco secciones, un inventario de 14 elementos y
              dos mejoras, que son hacer visible la cobertura de entregas y adaptar el menú al rol de la persona.
            </p>
            <ul className="grid gap-3 sm:grid-cols-3">
              {[
                ['Frescura', 'Verde de campo y fotos del producto.'],
                ['Cercanía', 'Letra amable y trato de "tú".'],
                ['Confianza', 'Contraste alto y orden constante.'],
              ].map(([t, d]) => (
                <li key={t} className="rounded-2xl bg-verde-claro p-5 text-profundo">
                  <p className="font-titulo text-h4 font-medium">{t}</p>
                  <p>{d}</p>
                </li>
              ))}
            </ul>
          </Seccion>

          <Seccion id="tipografia" titulo="1. Tipografía">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="tarjeta p-6">
                <p aria-hidden="true" className="font-titulo text-h1 font-bold text-marca">
                  Aa Ññ 123
                </p>
                <h3 className="mt-3 text-h4 font-medium">Poppins, primaria</h3>
                <p>Títulos, nombres, precios y botones. Su peso Bold destaca el precio.</p>
              </div>
              <div className="tarjeta p-6">
                <p aria-hidden="true" className="font-cuerpo text-h1 font-medium text-marca">
                  Aa Ññ 123
                </p>
                <h3 className="mt-3 text-h4 font-medium">Inter, secundaria</h3>
                <p>Cuerpo, ayudas y datos. Es legible en 14 y 16 px, incluso con luz fuerte.</p>
              </div>
            </div>
            <Tabla
              titulo="Cinco familias evaluadas"
              columnas={['Opción', 'Legibilidad', 'Jerarquía', 'Coherencia', 'Decisión']}
            >
              <Filas filas={OPCIONES} />
            </Tabla>
            <Tabla titulo="Escala tipográfica" columnas={['Nivel', 'Muestra', 'Tamaño', 'Fuente y peso', 'Uso']}>
              {ESCALA.map(([nivel, tamano, fuente, uso, clase]) => (
                <tr key={nivel}>
                  <th scope="row">{nivel}</th>
                  <td className={clase}>Cosecha</td>
                  <td className="whitespace-nowrap">{tamano}</td>
                  <td>{fuente}</td>
                  <td>{uso}</td>
                </tr>
              ))}
            </Tabla>
            <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5">
              <li>El cuerpo nunca baja de 16 px; 14 px es solo para apoyo.</li>
              <li>El interlineado es de 1,5 en los párrafos.</li>
              <li>Solo dos familias y cuatro pesos, para cargar rápido con conexiones limitadas.</li>
              <li>Arial y sans-serif son el respaldo si las fuentes no cargan.</li>
            </ul>
            <EnLaWeb>
              <p>
                Las dos letras se sirven desde la propia página, sin depender de otro sitio, y en cuatro pesos: 400, 500, 600
                y 700.
              </p>
              <Tabla titulo="Dónde se usa cada letra" columnas={['Lugar', 'Letra', 'Tamaño', 'Archivo']}>
                <Filas filas={USO_LETRA} />
              </Tabla>
            </EnLaWeb>
          </Seccion>

          <Seccion id="color" titulo="2. Color">
            <p className="max-w-3xl">
              El color dominante es un verde de campo. Es medio y algo oscuro para sostener texto blanco y verse serio en
              pagos y pedidos. El ámbar evoca el sol y la cosecha, y los neutros tienen un tinte verdoso.
            </p>
            <div>
              <h3 className="text-h4 font-medium">Regla 60-30-10</h3>
              <div aria-hidden="true" className="mt-3 flex h-14 overflow-hidden rounded-2xl border border-trazo-fuerte">
                {REPARTO.map(([p, , , hex]) => (
                  <span key={p} style={{ width: p.replace(' ', ''), backgroundColor: hex }} />
                ))}
              </div>
              <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                {REPARTO.map(([p, nombre, uso, hex]) => (
                  <li key={p}>
                    <p className="font-medium">
                      <Muestra hex={hex} /> {p} · {nombre}
                    </p>
                    <p className="text-apoyo text-debil">{uso}</p>
                  </li>
                ))}
              </ul>
            </div>
            <h3 className="text-h4 font-medium">Paleta</h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {PALETA.map(([rol, hex, hsb, uso]) => (
                <li key={hex} className="tarjeta flex gap-4 p-4">
                  <span
                    aria-hidden="true"
                    className="size-16 shrink-0 rounded-xl border border-trazo-debil"
                    style={{ backgroundColor: hex }}
                  />
                  <div className="min-w-0">
                    <p className="font-titulo font-medium">{rol}</p>
                    <p className="text-apoyo">
                      <strong className="font-semibold">{hex}</strong> · HSB {hsb}
                    </p>
                    <p className="text-apoyo text-debil">{uso}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Tabla titulo="Contraste (WCAG 2.1)" columnas={['Primer plano', 'Fondo', 'Mínimo AA', 'Obtenido', 'AA', 'AAA (7:1)']}>
              {CONTRASTES.map(([a, ha, b, hb, minimo, valor]) => (
                <tr key={ha + hb}>
                  <th scope="row">
                    <Muestra hex={ha} /> {a}
                  </th>
                  <td>
                    <Muestra hex={hb} /> {b}
                  </td>
                  <td>{razon(minimo)}</td>
                  <td className="font-semibold">{razon(valor)}</td>
                  <td>Cumple</td>
                  <td>{minimo === 3 ? 'No aplica' : valor >= 7 ? 'Cumple' : 'No'}</td>
                </tr>
              ))}
            </Tabla>
            <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5">
              <li>
                <strong className="font-semibold">No depender solo del color:</strong> los estados llevan color, ícono y
                texto.
              </li>
              <li>
                <strong className="font-semibold">Un color para la acción:</strong> lo que se toca es verde; el ámbar solo
                informa y nunca es texto sobre fondo claro.
              </li>
              <li>
                <strong className="font-semibold">Errores:</strong> el rojo se reserva para errores y rechazos, siempre con
                un mensaje.
              </li>
            </ul>
            <EnLaWeb>
              <p>Cada color es una variable con nombre: si se cambia en un archivo, cambia en toda la página.</p>
              <Tabla titulo="Dónde se usa cada color" columnas={['Lugar', 'Color', 'Archivo']}>
                {USO_COLOR.map(([lugar, nombre, hex, archivo]) => (
                  <tr key={lugar}>
                    <th scope="row">{lugar}</th>
                    <td className="whitespace-nowrap">
                      <Muestra hex={hex} /> {nombre} {hex}
                    </td>
                    <td>{archivo}</td>
                  </tr>
                ))}
              </Tabla>
            </EnLaWeb>
          </Seccion>

          <Seccion id="logo" titulo="3. Logo y eslogan">
            <p className="max-w-3xl">
              El brote representa al productor y su cultivo; la línea de tierra, el surco; y el sol ámbar, la cosecha. El
              nombre usa dos pesos de Poppins: "Campo" en Bold y "Directo" en Medium.
            </p>
            <ul className="sin-espaciar grid gap-3 text-center sm:grid-cols-2 xl:grid-cols-4">
              <li className="tarjeta flex flex-col items-center gap-3 p-6">
                <Isotipo className="size-14" />
                <span className="font-titulo text-h4">
                  <span className="font-bold text-marca">Campo</span>
                  <span className="font-medium">Directo</span>
                </span>
                <span className="mt-auto text-apoyo text-debil">Principal</span>
              </li>
              <li className="flex flex-col items-center gap-3 rounded-2xl bg-marca p-6 text-fondo">
                <Isotipo sobreVerde className="size-14" />
                <span className="font-titulo text-h4">
                  <span className="font-bold">Campo</span>
                  <span className="font-medium">Directo</span>
                </span>
                <span className="mt-auto text-apoyo">Sobre verde</span>
              </li>
              <li className="flex flex-col items-center gap-3 rounded-2xl border border-trazo-debil bg-relleno p-6">
                <Isotipo className="size-20" />
                <span className="mt-auto text-apoyo text-debil">Ícono de la app</span>
              </li>
              <li className="tarjeta flex flex-col items-center gap-3 p-6">
                <svg viewBox="0 0 64 64" className="size-14 fill-fuerte" aria-hidden="true">
                  <circle cx="17" cy="17" r="6" />
                  <path d={TRAZO_BROTE} />
                </svg>
                <span className="font-titulo text-h4">
                  <span className="font-bold">Campo</span>
                  <span className="font-medium">Directo</span>
                </span>
                <span className="mt-auto text-apoyo text-debil">Monocromática</span>
              </li>
            </ul>
            <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5">
              <li>Área de seguridad: la altura de la "C" de Campo.</li>
              <li>Tamaño mínimo: 24 px de alto el isotipo y 120 px de ancho el logo completo.</li>
            </ul>
            <figure className="rounded-3xl bg-ambar-claro p-6 text-ambar-oscuro md:p-8">
              <blockquote className="font-titulo text-h3 font-semibold">Del surco a tu mesa, sin intermediarios.</blockquote>
              <figcaption className="mt-2 max-w-2xl">
                Resume la propuesta y nombra el problema: los intermediarios. Se descartó "Fresco del campo, directo a tu
                mesa" porque no menciona la ventaja para el productor.
              </figcaption>
            </figure>
            <EnLaWeb>
              <p>El logo está dibujado en SVG: se ve nítido en cualquier tamaño y toma los colores de la paleta.</p>
              <Tabla titulo="Dónde aparecen el logo y el eslogan" columnas={['Lugar', 'Uso', 'Archivo']}>
                <Filas filas={USO_LOGO} />
              </Tabla>
            </EnLaWeb>
          </Seccion>

          <Seccion id="accesibilidad" titulo="4. Accesibilidad">
            <p className="max-w-3xl">
              El documento se apoya en WCAG 2.1. En la web la meta es WCAG 2.2, nivel AA, y se suma un botón flotante con
              cinco opciones para que cada persona adapte la página.
            </p>
            <Tabla titulo="Opciones del botón de accesibilidad" columnas={['Opción', 'Ayuda a', 'Criterio']}>
              <Filas filas={OPCIONES_ACCESIBILIDAD} />
            </Tabla>
            <EnLaWeb>
              <p>Los cuatro principios de WCAG y el lugar donde se aplican:</p>
              <Tabla titulo="Criterios aplicados" columnas={['Principio', 'Qué se hizo', 'Criterio', 'Archivo']}>
                <Filas filas={USO_ACCESIBILIDAD} />
              </Tabla>
              <p className="rounded-xl bg-ambar-claro p-4 text-ambar-oscuro">
                Se comprueba con pruebas automáticas y con teclado. Faltan pruebas con lectores de pantalla y con personas
                con discapacidad, así que no se afirma un cumplimiento total.
              </p>
              <Link to="/accesibilidad" className="enlace inline-flex min-h-11 items-center self-start">
                Probar las opciones de accesibilidad
              </Link>
            </EnLaWeb>
          </Seccion>

          <Seccion id="normatividad" titulo="5. Normatividad">
            <p className="max-w-3xl">
              Las pautas WCAG son una recomendación técnica. Lo que las vuelve obligatorias son las leyes de cada país, que
              casi siempre las citan como la forma de cumplir. Así se fue construyendo ese marco:
            </p>
            <ol className="flex max-w-3xl flex-col border-l-2 border-marca">
              {LINEA_TIEMPO.map(([anio, lugar, norma, detalle]) => (
                <li key={anio + norma} className="relative pb-6 pl-6 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-2.25 top-1.5 size-4 rounded-full border-2 border-marca bg-fondo"
                  />
                  <p className="text-apoyo font-semibold text-marca">
                    {anio} · {lugar}
                  </p>
                  <p className="font-titulo font-medium">{norma}</p>
                  <p className="text-apoyo text-debil">{detalle}</p>
                </li>
              ))}
            </ol>
            <Tabla titulo="Normas principales por región" columnas={['Región', 'Normas', 'A quién obliga', 'Estándar técnico']}>
              <Filas filas={NORMAS} />
            </Tabla>
            <p className="rounded-xl bg-ambar-claro p-4 text-ambar-oscuro">
              Las fechas de cumplimiento pueden cambiar: en abril de 2026 el Departamento de Justicia de EE. UU. aplazó un
              año las de la regla ADA Título II. Conviene revisar la fuente oficial antes de citarlas.
            </p>
            <EnLaWeb>
              <p>Qué significa cada norma para CampoDirecto:</p>
              <Tabla titulo="Normas y CampoDirecto" columnas={['Norma', 'Aplicación']}>
                <Filas filas={NORMAS_CAMPODIRECTO} />
              </Tabla>
            </EnLaWeb>
          </Seccion>

          <Seccion id="pantallas" titulo="6. Pantallas">
            <ul className="grid gap-4 sm:grid-cols-2">
              {PANTALLAS.map(({ nombre, inventario, decision, ruta }) => (
                <li key={nombre} className="tarjeta flex flex-col gap-2 p-5">
                  <h3 className="text-h4 font-medium">{nombre}</h3>
                  <p className="text-apoyo text-debil">{inventario}</p>
                  <p>{decision}</p>
                  {ruta ? (
                    <Link to={ruta} className="enlace mt-auto inline-flex min-h-11 items-center self-start">
                      Ver {nombre.toLowerCase()} en la web
                    </Link>
                  ) : (
                    <p className="insignia mt-auto self-start bg-ambar-claro text-ambar-oscuro">Pendiente en la web</p>
                  )}
                </li>
              ))}
            </ul>
            <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5">
              <li>Tres niveles de lectura: título, dato clave y detalle.</li>
              <li>Botones y campos de 44 px o más, cómodos con una mano o con manos de trabajo.</li>
              <li>La sección activa se marca con color y texto en semibold, además de una píldora o una línea.</li>
              <li>Los fondos de color agrupan; no llevan texto largo.</li>
            </ul>
          </Seccion>

          <Seccion id="justificacion" titulo="7. Justificación">
            <dl className="grid gap-4 sm:grid-cols-2">
              {PRINCIPIOS.map(([t, d]) => (
                <div key={t} className="rounded-2xl bg-relleno p-5">
                  <dt className="font-titulo font-medium">{t}</dt>
                  <dd className="mt-1">{d}</dd>
                </div>
              ))}
            </dl>
          </Seccion>

          <Seccion id="cambios" titulo="Del documento a la web">
            <p className="max-w-3xl">Al construir la página, algunas decisiones cambiaron:</p>
            <Tabla titulo="Diferencias con el documento" columnas={['En el documento', 'En la web']}>
              <Filas filas={CAMBIOS} />
            </Tabla>
          </Seccion>

          <Seccion id="referencias" titulo="Referencias">
            <ul className="flex max-w-3xl flex-col gap-3 wrap-anywhere">
              <li>
                Congreso de Colombia. (2013). <cite>Ley Estatutaria 1618 de 2013</cite>.
              </li>
              <li>
                Heller, E. (2004). <cite>Psicología del color: Cómo actúan los colores sobre los sentimientos y la razón</cite>.
                Gustavo Gili.
              </li>
              <li>
                Lupton, E. (2010). <cite>Thinking with type: A critical guide for designers, writers, editors, and students</cite>{' '}
                (2.ª ed.). Princeton Architectural Press.
              </li>
              <li>
                Ministerio de Tecnologías de la Información y las Comunicaciones. (2020).{' '}
                <cite>Resolución 1519 de 2020, Anexo 1: Directrices de accesibilidad web</cite>.
              </li>
              <li>
                Parlamento Europeo y Consejo de la Unión Europea. (2019).{' '}
                <cite>Directiva (UE) 2019/882 sobre los requisitos de accesibilidad de los productos y servicios</cite>.
              </li>
              <li>
                U.S. Department of Justice. (2026). <cite>Title II web rule: compliance date extension</cite>.{' '}
                <a className="enlace" href="https://www.ada.gov/title-ii-web-rule/">
                  https://www.ada.gov/title-ii-web-rule/
                </a>
              </li>
              <li>
                World Wide Web Consortium. (2018). <cite>Web Content Accessibility Guidelines (WCAG) 2.1</cite>.{' '}
                <a className="enlace" href="https://www.w3.org/TR/WCAG21/">
                  https://www.w3.org/TR/WCAG21/
                </a>
              </li>
              <li>
                World Wide Web Consortium. (2023). <cite>Web Content Accessibility Guidelines (WCAG) 2.2</cite>.{' '}
                <a className="enlace" href="https://www.w3.org/TR/WCAG22/">
                  https://www.w3.org/TR/WCAG22/
                </a>
              </li>
              <li>
                Google. (s. f.). <cite>Google Fonts: Poppins e Inter</cite>.{' '}
                <a className="enlace" href="https://fonts.google.com/">
                  https://fonts.google.com/
                </a>
              </li>
            </ul>
          </Seccion>
        </div>
      </div>
    </div>
  );
}