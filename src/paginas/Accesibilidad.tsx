import { ControlesAccesibilidad } from '../componentes/Accesibilidad.tsx';

const TECLAS = [
  ['Tab y Mayús + Tab', 'Avanzar o retroceder entre enlaces, botones y campos.'],
  ['Enter', 'Abrir un enlace o activar un botón.'],
  ['Barra espaciadora', 'Activar un botón o marcar una casilla.'],
  ['Flechas', 'Cambiar de opción en un grupo, como el tamaño del texto.'],
  ['Esc', 'Cerrar el carrito o las opciones de accesibilidad.'],
];

const MEDIDAS = [
  'El texto y los controles cumplen el contraste mínimo del nivel AA; con alto contraste, los textos llegan a 7:1.',
  'Los botones principales miden al menos 44 por 44 píxeles.',
  'Todo se puede usar con teclado, el foco siempre se ve y hay un enlace para saltar al contenido.',
  'Los estados se indican con texto e ícono, nunca solo con color.',
  'Los cambios del carrito, los errores y los resultados se anuncian a los lectores de pantalla.',
  'El diseño se adapta desde 320 píxeles de ancho, sin desplazamiento horizontal.',
];

const LIMITES = [
  'La revisión ha sido automática y con teclado. Faltan pruebas con lectores de pantalla y con personas con discapacidad.',
  'No hay certificación externa.',
  'Todavía no hay un canal de contacto para reportar barreras.',
];

export function Accesibilidad() {
  return (
    <div className="flex flex-col gap-8">
      <title>Accesibilidad | CampoDirecto</title>
      <div className="flex max-w-3xl flex-col gap-3">
        <h1 className="text-h3 font-bold md:text-h1">Accesibilidad</h1>
        <p>
          Queremos que cualquier persona pueda comprar y vender aquí. Nuestra meta es cumplir las Pautas de Accesibilidad
          para el Contenido Web (WCAG) 2.2, nivel AA.
        </p>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
        <section aria-labelledby="ajusta" className="tarjeta p-5">
          <h2 id="ajusta" className="mb-4 text-h4 font-semibold">
            Ajusta la página
          </h2>
          <ControlesAccesibilidad />
        </section>
        <div className="flex max-w-3xl flex-col gap-8">
          <section aria-labelledby="medidas">
            <h2 id="medidas" className="text-h4 font-semibold">
              Qué hacemos
            </h2>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-5">
              {MEDIDAS.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="teclado">
            <h2 id="teclado" className="text-h4 font-semibold">
              Navegar con el teclado
            </h2>
            <dl className="mt-3 flex flex-col gap-3">
              {TECLAS.map(([tecla, uso]) => (
                <div key={tecla}>
                  <dt className="font-medium">{tecla}</dt>
                  <dd>{uso}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="limites">
            <h2 id="limites" className="text-h4 font-semibold">
              Lo que falta
            </h2>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-5">
              {LIMITES.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
