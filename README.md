# CampoDirecto

Del surco a tu mesa, sin intermediarios. Plataforma web que conecta a productores agrícolas del Valle del Cauca
con familias, restaurantes y tiendas de barrio.

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

**Tecnologías:** TypeScript, Node.js, Vite, React, React Router, TanStack Query, Tailwind CSS, Supabase
(PostgreSQL con RLS), Vitest, PGlite, Docker y GitHub Actions.

## Propósito

Los productores pequeños venden a intermediarios que pagan poco, y los compradores no saben de dónde viene lo que
comen. CampoDirecto permite comprar directamente a fincas validadas, ver quién cultiva cada producto, recibirlo en casa
en un horario elegido y pagar al recibir.

## Usuarios

| Rol | Qué hace |
|---|---|
| **Visitante** | Explora productos y fincas, verifica si entregamos en su municipio y arma un carrito |
| **Comprador** | Lo anterior, más finalizar la compra, seguir y cancelar pedidos, y guardar direcciones |
| **Productor** | Registra su finca, que queda pendiente de validación (su panel de pedidos llega en la fase 5) |
| **Administrador** | Valida productores (fase 6) |

## Recorrido principal

1. **Explorar**: buscar y filtrar productos; ver la finca de cada uno.
2. **Verificar cobertura**: «¿Dónde entregamos?» dice si llega al municipio, el costo de envío y los horarios.
3. **Armar el carrito**: nunca deja pasar de lo disponible.
4. **Ingresar o registrarse** como comprador.
5. **Finalizar compra**: dirección guardada, día (de mañana a 7 días), horario de la zona y pago contra entrega. Se
   crea un pedido por finca.
6. **Seguir el pedido**: Recibido → En preparación → En camino → Entregado. Se puede cancelar mientras esté en Recibido.

| Finalizar compra | Mis pedidos |
|---|---|
| ![Finalizar compra](docs/evidencias/finalizar-compra.png) | ![Mis pedidos](docs/evidencias/mis-pedidos.png) |

**Entidades principales:** municipios y zonas de entrega, fincas, productos, perfiles, direcciones, pedidos y líneas de
pedido. Un pedido pertenece a un comprador y a una finca; cada línea, a un pedido y a un producto.

## Arquitectura

```
React (SPA)  ──>  dominio/ (reglas puras)
     │            datos/   (Supabase o datos de ejemplo)  ──HTTPS──>  Supabase: Auth + PostgREST + PostgreSQL (RLS)
     │            estado/  (sesión, carrito, municipio)                └─ crear_pedidos / cancelar_pedido (transacciones)
     └──────────> observabilidad/ (registro, tiempo límite, disponibilidad)
```

Responsabilidades, dependencias, riesgos y decisiones: **[docs/arquitectura.md](docs/arquitectura.md)**.

## Reglas de negocio

| | Regla | Dónde se aplica |
|---|---|---|
| RN1 | Entrega de mañana a 7 días (hora de Colombia) | Base de datos e interfaz |
| RN2 | No se vende más de lo disponible; cantidades enteras de 1 a 1000; todo o nada | Base de datos (con bloqueo) y carrito |
| RN3 | Solo se cancela un pedido en Recibido, y el inventario vuelve | Base de datos e interfaz |
| RN4 | Un pedido por finca, cada uno con su envío y con los precios del servidor | Base de datos |
| RN5 | Solo compradores compran, a sus propias direcciones con cobertura y en horarios de la zona | Base de datos e interfaz |
| RN6 | El público solo ve fincas validadas y productos publicados | RLS |
| RN7 | Un rechazo siempre lleva motivo | Restricción de la tabla |

Ejemplos válidos, inválidos y límite, con la prueba que cubre cada uno: **[docs/reglas-de-negocio.md](docs/reglas-de-negocio.md)**.

## Empezar

Requiere Node.js 22.18 o superior (CI usa Node 24).

```bash
npm install
npm run dev
```

Sin configurar nada, la app usa datos y cuentas de ejemplo (en *Ingresar* hay un acceso rápido por rol). Las cuentas de
ejemplo viven en memoria y se borran al recargar.

## Conectar Supabase

1. Creen un proyecto en Supabase.
2. En **SQL Editor**, ejecuten en este orden los archivos de `supabase/migrations`: `20261123000000_catalogo.sql`,
   `20261123010000_cuentas.sql` y `20261211000000_pedidos.sql`. Después, `supabase/seed.sql`.
3. En **Authentication > URL Configuration**, pongan `http://localhost:5173` como Site URL y agreguen
   `http://localhost:5173/cuenta` y `http://localhost:5173/restablecer` como Redirect URLs.
4. Creen `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (la clave **publicable**). Al final de
   `.env.example` están las dos líneas de ejemplo.
5. Reinicien `npm run dev`.

El registro solo crea compradores y productores. Para nombrar un administrador, regístrenlo como comprador y en SQL
Editor ejecuten:

```sql
update public.perfiles set rol = 'administrador'
where id = (select id from auth.users where email = 'correo-de-la-persona');
```

La clave secreta (`service_role`) nunca va en el proyecto: todo lo que empieza por `VITE_` queda visible en el
navegador.

### Configuración

| Variable | Dónde | Para qué | ¿Secreta? |
|---|---|---|---|
| `VITE_SUPABASE_URL` | `.env.local` | URL del proyecto de Supabase | No (va al navegador) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env.local` | Clave publicable | No (protegida por RLS) |
| `VITE_VERSION` | CI | Commit que se muestra en `/version.json` y `/estado` | No |
| `POSTGRES_PASSWORD`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY` | `.env` (Docker) | Supabase propio en contenedores; los genera `npm run docker:env` | **Sí** |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `URL_PRODUCCION` | Variables de GitHub | Build y verificación de CD | No |
| `DEPLOY_HOOK_URL` | Secreto de GitHub (opcional) | Disparar el despliegue | **Sí** |

`.env` y `.env.local` están en `.gitignore` y `.dockerignore`. `.env.example` solo tiene nombres y valores no secretos.

## Docker

Levanta la app completa en este equipo, con un Supabase propio en contenedores (no hace falta una cuenta en
supabase.com). Requiere Docker Desktop (o Docker Engine) con Compose v2.

```bash
npm run docker:env        # una sola vez: crea .env con contraseñas y claves aleatorias
docker compose up -d --build
```

| Dirección | Qué es |
|---|---|
| http://localhost:8080 | La app |
| http://localhost:8080/salud y `/version.json` | Salud del contenedor y versión (para identificarla: `APP_VERSION=$(git rev-parse --short HEAD) docker compose up -d --build`) |
| http://localhost:8000 | API (Auth en `/auth/v1`, REST en `/rest/v1`) |
| http://localhost:8025 | Correos de confirmación y de restablecer contraseña (Mailpit) |
| `localhost:54322` | PostgreSQL, usuario `postgres`, contraseña `POSTGRES_PASSWORD` de `.env` |

Servicios (`compose.yaml`):

| Servicio | Imagen | Papel |
|---|---|---|
| `frontend` | `Dockerfile` (Node → nginx sin root) | Sirve `dist`; la URL y la clave anon se incrustan al construir |
| `api` | nginx | Puerta de entrada: exige `apikey`, aplica CORS para `SITE_URL` y enruta a `auth` y `rest` |
| `auth` | `supabase/gotrue` | Registro, ingreso y correos |
| `rest` | `postgrest/postgrest` | Las consultas de la app, con RLS |
| `db` | `supabase/postgres` | PostgreSQL con los roles y el esquema `auth` de Supabase; datos en el volumen `db-data` |
| `migraciones` | `supabase/postgres` | Aplica `supabase/migrations` y `seed.sql` en cada arranque; solo lo que falta |
| `correo` | `axllent/mailpit` | Recibe los correos de Auth |

Orden de arranque: `db` → `auth` y `rest` → `migraciones` → `api` → `frontend`. Si una migración falla, se revierte
entera, `api` no arranca y el error queda en `docker compose logs migraciones`.

| Comando | Qué hace |
|---|---|
| `docker compose up -d --build` | Construye y arranca todo en segundo plano |
| `docker compose ps` | Estado y salud de cada servicio |
| `docker compose logs -f api auth` | Registros en vivo (sin nombres: todos) |
| `docker compose stop` / `start` | Detiene / reanuda sin borrar contenedores |
| `docker compose down` | Detiene y borra contenedores y redes; **los datos se conservan** |
| `docker compose down -v` | Lo anterior y además **borra la base de datos** |
| `docker compose build --no-cache frontend` | Reconstruye el frontend desde cero |
| `docker compose up -d --build frontend` | Reconstruye solo el frontend (tras cambiar `src` o la URL/clave) |
| `docker compose run --rm migraciones` | Aplica migraciones nuevas sin reiniciar nada |
| `docker compose exec db psql -U postgres` | Consola SQL |
| `docker build --target pruebas .` | Lint y pruebas dentro de Docker (para CI) |

Notas:

- `.env` tiene los secretos y no se sube (está en `.gitignore` y `.dockerignore`). `SERVICE_ROLE_KEY` salta RLS: nunca
  va al frontend.
- La contraseña de PostgreSQL se fija al crear el volumen. Si generan un `.env` nuevo, borren antes la base con
  `docker compose down -v`.
- Para nombrar un administrador usen el `update` de la sección anterior en `docker compose exec db psql -U postgres`.
- Por defecto los puertos solo escuchan en `127.0.0.1`. Para abrir la app a otro equipo, cambien `BIND_ADDRESS`,
  `SUPABASE_PUBLIC_URL`, `SITE_URL` y `ADDITIONAL_REDIRECT_URLS` en `.env` y reconstruyan el frontend.
- El volumen de datos es de desarrollo. En producción pongan HTTPS delante de `frontend` y `api`, y un SMTP real en
  `SMTP_*`.

## Pruebas

```bash
npm test
```

136 pruebas en 9 archivos: reglas de dominio, migraciones y RLS sobre PostgreSQL en memoria (PGlite), integración entre
el cliente de Supabase, los servicios y el registro, configuración de Docker, observabilidad y accesibilidad. Riesgos
cubiertos y demostración de una prueba fallida: **[docs/pruebas.md](docs/pruebas.md)**.

## Observabilidad

- **`/estado`** (enlace «Estado del servicio» en el pie): indicador de disponibilidad, versión y últimos eventos.
- **`/salud`** y **`/version.json`** en el contenedor del frontend; `:8000/health` en la API de Docker.
- **Registro JSON** en la consola del navegador. Oculta correos, nombres, direcciones, tokens, claves e identificadores.
- **Errores controlados**: mensajes claros con «Reintentar», un código de referencia si una pantalla falla, y un tiempo
  límite de 15 s para Supabase.

Eventos, escenario de fallo reproducido y cómo investigarlo: **[docs/observabilidad.md](docs/observabilidad.md)**.

## CI/CD y artefactos

- **CI** ([`ci.yml`](.github/workflows/ci.yml)), en cada PR y en cada push a `main`: tipos → lint → pruebas → build →
  imagen Docker → prueba de humo del contenedor. Si un paso falla, la ejecución queda en rojo y no se generan
  artefactos.
- **CD** ([`cd.yml`](.github/workflows/cd.yml)), al crear una etiqueta `vX.Y.Z`: CI completo → imagen en GHCR →
  Release con el zip → aprobación humana → despliegue → verificación de `/salud` y de la versión.

| Artefacto | Nombre |
|---|---|
| Build web | `campodirecto-web-<sha>` (Actions) y `campodirecto-web-vX.Y.Z.zip` (Releases) |
| Reporte de pruebas | `reporte-pruebas-<sha>` (JUnit) |
| Imagen | `campodirecto-imagen-<sha>` (Actions) y `ghcr.io/<dueño>/<repo>/frontend:vX.Y.Z` (Packages) |

Pasos automáticos, decisiones humanas, configuración de GitHub y cómo volver atrás:
**[docs/entrega-continua.md](docs/entrega-continua.md)**. Ramas, commits y revisión de PR:
**[CONTRIBUTING.md](CONTRIBUTING.md)**.

## Decisiones técnicas

- **D1. Las reglas de dinero e inventario viven en la base de datos**: funciones SQL transaccionales con bloqueo; las
  tablas de pedidos solo se leen. Protege del riesgo priorizado, la sobreventa o los precios manipulados.
- **D2. Una sola capa de reintentos y tiempo límite para Supabase**: un fallo se ve en ~1,3 s en vez de más de 6 s.
- **D3. Observabilidad sin servicios de terceros** en el MVP.
- **Modo ejemplo**: sin Supabase la app funciona con las mismas reglas, para desarrollar, probar y demostrar.

Beneficios, limitaciones y alternativas: [docs/arquitectura.md](docs/arquitectura.md).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Revisa tipos y genera `dist` (con `version.json`) |
| `npm run preview` | Sirve `dist` en local |
| `npm test` | Todas las pruebas |
| `npm run typecheck` | Solo revisión de tipos |
| `npm run lint` | Revisión de código |
| `npm run seed:generar` | Regenera `supabase/seed.sql` desde `src/datos/ejemplo.ts` |
| `npm run docker:env` | Crea `.env` para Docker con secretos aleatorios (no sobrescribe uno existente) |

## Estructura

- `src/dominio`: reglas sin interfaz (filtros, cobertura, carrito, pedidos y menú por rol).
- `src/datos`: acceso a datos, cuentas y pedidos (Supabase o ejemplo).
- `src/estado`: sesión, carrito y municipio de entrega.
- `src/observabilidad`: registro, llamadas vigiladas a la API e indicador de disponibilidad.
- `src/componentes` y `src/paginas`: interfaz.
- `supabase`: esquema, políticas RLS, funciones de pedidos y datos iniciales.
- `pruebas`: pruebas automatizadas (Vitest).
- `docker`: configuración de nginx (frontend y API) y scripts de la base de datos para Docker.
- `.github`: workflows de CI/CD y plantilla de Pull Request.
- `docs`: arquitectura, reglas, pruebas, observabilidad, entrega continua, sustentación y descripciones de PR.

## Avance

| Fase | Elementos | Estado |
|---|---|---|
| 1. Base | Sistema visual, menú por rol | Lista |
| 2. Explorar | 1, 2, 3, 4 y 6 | Lista |
| 3. Cuentas | 7 | Lista |
| 4. Comprar | 8 y 9 | Lista: pedido por finca, pago contra entrega y "Mis pedidos" |
| 5. Vender y seguir | 10, 12 y 13 | Pendiente |
| 6. Completar | 5, 11 y 14 | Pendiente |

## Decisiones del equipo

1. El productor entrega; el conductor es un texto opcional.
2. El productor marca "Entregado" y el comprador puede reportar un problema.
3. Se agregan los estados Rechazado (con motivo) y Cancelado (solo antes de prepararse); ambos devuelven el inventario.
4. Un productor no compra con su misma cuenta en el MVP.
5. Un carrito con varias fincas genera un pedido por finca.
6. La cobertura es de toda la plataforma, no de cada finca.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/arquitectura.md](docs/arquitectura.md) | Responsabilidades, dependencias, riesgos y decisiones |
| [docs/reglas-de-negocio.md](docs/reglas-de-negocio.md) | Reglas con casos válidos, inválidos y límite |
| [docs/pruebas.md](docs/pruebas.md) | Estrategia, riesgos cubiertos y prueba fallida |
| [docs/observabilidad.md](docs/observabilidad.md) | Indicadores, registro y escenario de fallo |
| [docs/entrega-continua.md](docs/entrega-continua.md) | Flujo de CI/CD, artefactos y configuración de GitHub |
| [docs/sustentacion.md](docs/sustentacion.md) | Guion de la demostración |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Ramas, commits y Pull Requests |
| [docs/prs/](docs/prs/) | Descripciones de los Pull Requests de esta entrega |
