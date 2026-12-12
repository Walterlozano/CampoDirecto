import { Link } from 'react-router';

export function Ayuda() {
  return (
    <div className="flex flex-col gap-4">
      <title>Ayuda e información | CampoDirecto</title>
      <h1 className="text-h3 font-bold md:text-h1">Ayuda e información</h1>
      <div className="tarjeta p-4">
        <h2 className="text-h4 font-medium">
          <Link to="/ayuda/entregas" className="enlace">
            Entregas y cobertura
          </Link>
        </h2>
        <p>Zonas atendidas, costos de envío y horarios.</p>
      </div>
      <div className="tarjeta p-4">
        <h2 className="text-h4 font-medium">
          <Link to="/accesibilidad" className="enlace">
            Accesibilidad
          </Link>
        </h2>
        <p>Tamaño del texto, contraste, uso con teclado y más opciones.</p>
      </div>
      <div className="tarjeta p-4">
        <h2 className="text-h4 font-medium">
          <Link to="/documentacion" className="enlace">
            Documentación
          </Link>
        </h2>
        <p>Tipografía, color, logo y decisiones de diseño del proyecto.</p>
      </div>
      <p className="text-debil">Pronto agregaremos las preguntas frecuentes y los datos de contacto.</p>
    </div>
  );
}
