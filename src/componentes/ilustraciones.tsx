/**
 * Ilustraciones propias de los productos, mientras no haya fotos. Lienzo de 160 × 120.
 * Los colores del producto son ilustración, no interfaz: por eso no salen de la paleta.
 */
import type { ReactNode } from 'react';
import type { Categoria } from '../dominio/tipos.ts';

const HOJA = '#3f8a4b';
const HOJA_OSCURA = '#1f4d2b';

function Sombra({ x = 80, ancho = 46 }: { x?: number; ancho?: number }) {
  return <ellipse cx={x} cy="103" rx={ancho} ry="5.5" fill="#1f2a22" opacity=".13" />;
}

function Brillo({ d }: { d: string }) {
  return <path d={d} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />;
}

function Tomate({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r / 32;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0-28c22-6 36 8 36 27 0 21-16 33-36 33S-36 20-36-1c0-19 14-33 36-27z" fill="#d23a2c" />
      <path d="M36-1c0 21-16 33-36 33-14 0-26-6-32-17 22 12 50 6 63-28 3 4 5 8 5 12z" fill="#a82a20" />
      <path d="M0-26c-10-6-18-5-24 2 8 0 12 2 16 6 0 5 2 9 6 13 1-6 3-10 5-13 4 4 9 5 15 4-2-5-6-9-11-11 6-3 12-3 18 0-5-8-13-9-22-3l-3-9-5 2z" fill={HOJA_OSCURA} />
      <Brillo d="M-25-4c0-6 3-10 7-13" />
    </g>
  );
}

function LimonEntero({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-34 0c4-18 18-27 34-25 12 1 22 8 27 18 5 1 8 4 9 7-1 4-4 6-9 7C22 18 12 24 0 25-16 26-30 18-34 0z" fill="#6fae3e" />
      <path d="M27 7C22 18 12 24 0 25-15 26-28 19-33 5c16 11 42 11 60 2z" fill="#4f8a2c" />
      <Brillo d="M-20-8c4-5 9-8 15-9" />
    </g>
  );
}

/** Corte circular con gajos: limón, lulo, maracuyá. */
function Corte({ x, y, r, cascara, pulpa, gajo }: { x: number; y: number; r: number; cascara: string; pulpa: string; gajo: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={cascara} />
      <circle r={r - 3.5} fill={pulpa} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path
          key={a}
          transform={`rotate(${a}) scale(${r / 26})`}
          d="M0-3C-7-10-7-17-5-19q5-3 10 0c2 2 2 9-5 16z"
          fill={gajo}
        />
      ))}
    </g>
  );
}

function Papa({ x, y, g = 0, e = 1 }: { x: number; y: number; g?: number; e?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${g}) scale(${e})`}>
      <path d="M-24 2c-1-13 10-21 23-20 14 1 25 9 25 20 0 12-10 18-24 18S-23 14-24 2z" fill="#e2b64c" />
      <path d="M24 4c-1 11-11 16-24 16S-21 15-24 5c14 9 36 8 48-1z" fill="#c4953a" />
      <circle cx="-9" cy="-4" r="1.7" fill="#a87a2a" />
      <circle cx="8" cy="-7" r="1.7" fill="#a87a2a" />
      <circle cx="3" cy="5" r="1.7" fill="#a87a2a" />
    </g>
  );
}

function Mora({ x, y, e = 1 }: { x: number; y: number; e?: number }) {
  const granos = [[-12, -8], [0, -11], [12, -8], [-15, 3], [-5, 1], [6, 1], [15, 3], [-10, 13], [0, 13], [10, 13], [-5, 23], [5, 23]];
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M0-14c-9-7-17-6-20-1 6 4 12 5 20 3 8 2 14 1 20-3-3-5-11-6-20 1zM-2-14l2-13h4l-2 13z" fill={HOJA} />
      {granos.map(([cx = 0, cy = 0]) => (
        <g key={`${cx},${cy}`}>
          <circle cx={cx} cy={cy} r="7.5" fill="#57204a" />
          <circle cx={cx - 2} cy={cy - 2.5} r="2.2" fill="#a0588d" />
        </g>
      ))}
    </g>
  );
}

function Raiz({ x, y, g, color, sombra, e = 1 }: { x: number; y: number; g: number; color: string; sombra: string; e?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${g}) scale(${e})`}>
      <path d="M-46-9c12-9 40-10 62-5 16 3 28 8 34 14-6 6-18 10-34 12-22 4-50 3-62-4-5-4-5-13 0-17z" fill={color} />
      <path d="M50 0c-6 6-18 10-34 12-22 4-50 3-62-4-2-2-3-4-3-7 28 9 70 9 99-1z" fill={sombra} />
      <path d="M-32-10l5 7M-12-12l4 8M10-11l3 6M-22 9l4-6M0 12l3-6" stroke={sombra} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function Hojas({ x, y, tono }: { x: number; y: number; tono: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="10" fill={tono} />
      <circle cx="-9" cy="7" r="8" fill={tono} />
      <circle cx="9" cy="7" r="8" fill={tono} />
      <path d="M0 14V0M0 10l-8-3M0 10l8-3" stroke={HOJA_OSCURA} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </g>
  );
}

const DIBUJOS: Record<string, ReactNode> = {
  'tomate-chonto': (
    <>
      <Sombra ancho={56} />
      <Tomate x={108} y={74} r={25} />
      <Tomate x={64} y={66} r={34} />
    </>
  ),
  'cebolla-larga': (
    <>
      <Sombra ancho={58} />
      <g strokeLinecap="round" fill="none">
        <path d="M34 92C62 80 92 58 128 24" stroke="#3f8a4b" strokeWidth="9" />
        <path d="M32 84C58 70 84 46 108 16" stroke="#5aa653" strokeWidth="9" />
        <path d="M40 98c32-8 66-24 100-52" stroke="#2f6b3a" strokeWidth="9" />
        <path d="M34 92c12-5 24-11 35-19M32 84c10-5 20-12 30-21M40 98c12-3 24-7 36-13" stroke="#f6f8ea" strokeWidth="9" />
        <path d="M30 93l-9 5M29 85l-9 1M36 99l-7 6" stroke="#b9ad85" strokeWidth="2" />
        <path d="M58 70l22 25" stroke="#e8a317" strokeWidth="6" />
      </g>
    </>
  ),
  'aguacate-hass': (
    <>
      <Sombra ancho={56} />
      <path d="M56 14c13 0 16 14 22 30 8 22 2 56-24 56S22 70 31 46c6-16 12-32 25-32z" fill="#35502c" />
      <path d="M79 52c5 21-2 48-25 48-10 0-17-4-21-11 20 7 41-7 46-37z" fill="#263b20" />
      <Brillo d="M44 46c2-8 4-13 8-17" />
      <path d="M108 26c11 0 14 12 19 25 7 19 1 48-20 48S79 71 87 53c5-14 10-27 21-27z" fill="#35502c" />
      <path d="M108 32c8 0 10 10 15 22 6 17 1 39-16 39S86 70 92 55c4-12 8-23 16-23z" fill="#d9dd7c" />
      <path d="M108 40c5 0 8 8 11 17 5 14 1 31-12 31s-16-18-11-30c3-10 7-18 12-18z" fill="#eef0ae" />
      <circle cx="107" cy="72" r="12" fill="#7a4a26" />
      <circle cx="103.500" cy="68" r="3" fill="#b27b50" />
    </>
  ),
  yuca: (
    <>
      <Sombra ancho={58} />
      <Raiz x={80} y={50} g={-14} color="#8a6242" sombra="#6a4930" />
      <Raiz x={72} y={78} g={8} color="#9a7050" sombra="#74523a" />
      <ellipse cx="27" cy="72" rx="7" ry="10" fill="#f7f1e0" stroke="#74523a" strokeWidth="3" transform="rotate(8 27 72)" />
    </>
  ),
  'pimenton-rojo': (
    <>
      <Sombra />
      <path d="M80 30c12-9 36-6 38 18 2 22-12 52-25 52-6 0-9-3-13-3s-7 3-13 3c-13 0-27-30-25-52 2-24 26-27 38-18z" fill="#d23a2c" />
      <path d="M118 48c2 22-12 52-25 52-6 0-9-3-13-3 18-8 30-30 31-61 4 3 6 7 7 12zM80 34c-5 20-5 44 0 63-4 0-7 3-13 3 4-18 5-45 0-72 5 0 9 1 13 6z" fill="#a82a20" opacity=".7" />
      <path d="M62 30c8-7 28-7 36 0-6 5-12 4-18 1-6 3-12 4-18-1z" fill={HOJA} />
      <path d="M78 28c0-9 2-14 8-18l6 4c-5 3-7 7-7 14z" fill={HOJA_OSCURA} />
      <Brillo d="M52 58c-1-8 1-14 5-18" />
    </>
  ),
  lulo: (
    <>
      <Sombra ancho={54} />
      <circle cx="62" cy="66" r="34" fill="#e08a2e" />
      <path d="M96 66a34 34 0 0 1-62 19c22 10 50 0 57-38 3 6 5 12 5 19z" fill="#bd6c1e" />
      <path d="M62 34c-8-4-14-2-16 3 6 3 11 3 16 1 5 2 10 2 16-1-2-5-8-7-16-3z" fill={HOJA} />
      <Brillo d="M38 62c1-8 5-13 10-16" />
      <Corte x={113} y={74} r={26} cascara="#bd6c1e" pulpa="#f3e7a0" gajo="#8fb04a" />
    </>
  ),
  cilantro: (
    <>
      <Sombra ancho={34} />
      <g stroke={HOJA} strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M74 102C72 78 60 60 46 44M78 102c0-28-4-48-10-70M82 102c0-28 4-48 12-70M86 102c2-24 14-42 28-56M80 102V58" />
      </g>
      <Hojas x={42} y={42} tono="#4f9a4c" />
      <Hojas x={118} y={44} tono="#4f9a4c" />
      <Hojas x={66} y={27} tono="#3f8a4b" />
      <Hojas x={96} y={26} tono="#3f8a4b" />
      <Hojas x={80} y={48} tono="#63b05b" />
      <Hojas x={58} y={58} tono="#3f8a4b" />
      <Hojas x={102} y={58} tono="#3f8a4b" />
      <rect x="66" y="80" width="28" height="8" rx="4" fill="#e8a317" />
    </>
  ),
  mora: (
    <>
      <Sombra ancho={52} />
      <Mora x={110} y={74} e={0.95} />
      <Mora x={48} y={72} />
      <Mora x={80} y={50} e={1.1} />
    </>
  ),
  arracacha: (
    <>
      <Sombra ancho={58} />
      <Raiz x={84} y={46} g={-18} color="#ecc65e" sombra="#cf9f3c" e={0.9} />
      <Raiz x={78} y={66} g={2} color="#f0d078" sombra="#d4a746" />
      <Raiz x={74} y={88} g={10} color="#ecc65e" sombra="#cf9f3c" e={0.82} />
    </>
  ),
  habichuela: (
    <>
      <Sombra ancho={58} />
      <g fill="none" strokeLinecap="round">
        <path d="M28 88c34 6 74-8 104-46" stroke="#2f6b3a" strokeWidth="10" />
        <path d="M26 72c34 4 70-10 96-46" stroke="#4f9a4c" strokeWidth="10" />
        <path d="M38 98c34 2 70-8 98-36" stroke="#5fae58" strokeWidth="10" />
        <path d="M32 56c26 0 50-10 70-34" stroke="#3f8a4b" strokeWidth="10" />
        <path d="M40 72c22 0 46-10 64-28M50 97c24-1 48-9 66-22" stroke="#fff" strokeWidth="2.500" opacity=".4" />
      </g>
    </>
  ),
  maracuya: (
    <>
      <Sombra ancho={54} />
      <circle cx="60" cy="66" r="34" fill="#e3b32e" />
      <path d="M94 66a34 34 0 0 1-62 19c22 10 50 0 57-38 3 6 5 12 5 19z" fill="#bf8f1c" />
      <path d="M58 33c0-6 1-9 4-12l5 3c-2 2-3 5-3 9z" fill={HOJA_OSCURA} />
      <Brillo d="M36 62c1-8 5-13 10-16" />
      <circle cx="112" cy="73" r="27" fill="#bf8f1c" />
      <circle cx="112" cy="73" r="23.500" fill="#f8efd2" />
      <circle cx="112" cy="73" r="17.500" fill="#eb9a1f" />
      {[[104, 66], [113, 62], [120, 68], [103, 76], [112, 73], [121, 78], [109, 83], [117, 85]].map(([cx, cy]) => (
        <ellipse key={`${cx},${cy}`} cx={cx} cy={cy} rx="2" ry="3" fill="#3a2a1c" />
      ))}
    </>
  ),
  'papa-criolla': (
    <>
      <Sombra ancho={56} />
      <Papa x={80} y={46} g={-8} e={0.95} />
      <Papa x={50} y={78} g={12} e={1.1} />
      <Papa x={108} y={78} g={-14} e={1.05} />
      <Papa x={80} y={86} e={0.8} />
    </>
  ),
  zanahoria: (
    <>
      <Sombra ancho={58} />
      {[[0, 0], [10, 26]].map(([dx, dy]) => (
        <g key={dy} transform={`translate(${dx} ${dy}) rotate(-10 70 52)`}>
          <path d="M112 40c14-10 22-11 30-7-6 3-9 6-14 10 8-2 14 0 18 5-9 3-18 4-32 4z" fill={HOJA} />
          <path d="M110 36c6 4 8 18 2 24C92 70 58 66 22 54c30-18 68-24 88-18z" fill="#e8832a" />
          <path d="M113 52c0 3 0 6-1 8C92 70 58 66 22 54c34 4 66 6 91-2z" fill="#c4641a" />
          <path d="M92 40l2 7M74 42l2 6M56 47l2 5M84 58l1-5M66 58l1-4" stroke="#c4641a" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  'limon-tahiti': (
    <>
      <Sombra ancho={56} />
      <LimonEntero x={66} y={52} />
      <LimonEntero x={54} y={80} />
      <Corte x={110} y={74} r={26} cascara="#4f8a2c" pulpa="#eef3c2" gajo="#b9d765" />
    </>
  ),
};

const POR_CATEGORIA: Record<Categoria, ReactNode> = {
  verduras: DIBUJOS['cilantro'],
  frutas: DIBUJOS['maracuya'],
  tuberculos: DIBUJOS['papa-criolla'],
};

export const dibujoDe = (slug: string, categoria: Categoria): ReactNode =>
  DIBUJOS[slug] ?? POR_CATEGORIA[categoria];

export function DibujoCategoria({ categoria, className }: { categoria: Categoria; className?: string }) {
  const slug = { verduras: 'tomate-chonto', frutas: 'maracuya', tuberculos: 'papa-criolla' }[categoria];
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      {DIBUJOS[slug]}
    </svg>
  );
}

/** Escena del inicio: valle, surcos y una canasta con la cosecha. */
export function EscenaValle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 420" className={className} aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3d6" />
          <stop offset="1" stopColor="#fffaf0" />
        </linearGradient>
        <clipPath id="campo">
          <path d="M0 262c120-34 250-40 370-18 74 13 138 14 190 4v172H0z" />
        </clipPath>
      </defs>
      <rect width="560" height="420" fill="url(#cielo)" />
      <circle cx="410" cy="112" r="74" fill="#e8a317" opacity=".18" />
      <circle cx="410" cy="112" r="50" fill="#e8a317" />
      <path d="M0 214l74-62 60 40 84-84 92 92 60-44 90 66 100-52v120H0z" fill="#b9d3b8" />
      <path d="M0 246l96-58 84 46 98-74 106 82 84-40 92 48v70H0z" fill="#86b088" />
      <g clipPath="url(#campo)">
        <rect y="220" width="560" height="200" fill="#2f6b3a" />
        {[-260, -170, -90, -30, 20, 70, 130, 210, 300].map((dx) => (
          <path key={dx} d={`M280 236Q${280 + dx * 0.6} 310 ${280 + dx * 2.2} 430`} stroke="#3f8a4b" strokeWidth="13" fill="none" />
        ))}
      </g>
      <g transform="translate(84 176)">
        <path d="M0 40L46 8l46 32v46H0z" fill="#fff" />
        <path d="M-8 44L46 4l54 40-6 8-48-36-48 36z" fill="#b3261e" />
        <rect x="36" y="56" width="20" height="30" rx="2" fill="#6b4200" />
        <rect x="10" y="54" width="16" height="14" rx="2" fill="#86b088" />
        <rect x="66" y="54" width="16" height="14" rx="2" fill="#86b088" />
      </g>
      <ellipse cx="300" cy="398" rx="196" ry="14" fill="#1f2a22" opacity=".28" />
      <g transform="translate(150 204) scale(.92)">{DIBUJOS['cebolla-larga']}</g>
      <g transform="translate(296 196) scale(1.050)">{DIBUJOS['cilantro']}</g>
      <g transform="translate(120 222) scale(1.050)">{DIBUJOS['pimenton-rojo']}</g>
      <g transform="translate(322 230) scale(1)">{DIBUJOS['aguacate-hass']}</g>
      <g transform="translate(204 214) scale(1.150)">{DIBUJOS['tomate-chonto']}</g>
      <path d="M112 306h376l-26 92a10 10 0 0 1-10 8H148a10 10 0 0 1-10-8z" fill="#b9814a" />
      <path d="M112 306h376l-7 26H119z" fill="#d09a62" />
      <path d="M124 350h352M132 378h336" stroke="#8f5f32" strokeWidth="5" />
      <path d="M186 332l8 74M260 332l3 74M340 332l-3 74M414 332l-8 74" stroke="#8f5f32" strokeWidth="4" opacity=".7" />
    </svg>
  );
}
