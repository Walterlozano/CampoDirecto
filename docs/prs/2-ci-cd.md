# PR 2 · CI/CD con GitHub Actions

**Rama:** `ci/github-actions` → `feature/observabilidad` (cambiar la base a `main` cuando se fusione el PR 1)

## Problema

Nada comprobaba automáticamente que un cambio compila, pasa las pruebas y produce algo desplegable. Tampoco había un
artefacto que dijera de qué commit salió ni un camino definido para entregar una versión.

## Cambios

- `.github/workflows/ci.yml`, que corre en push a `main`, en cada PR y a mano:
  - Job `calidad`: Node 24 con caché, `npm ci`, tipos, oxlint, pruebas (reporte JUnit y anotaciones en el PR) y build
    con `VITE_VERSION=<sha>`.
  - Artefactos `campodirecto-web-<sha>` y `reporte-pruebas-<sha>`.
  - Job `docker`: valida `compose.yaml` con secretos de prueba, construye la imagen y hace una prueba de humo
    (`/salud`, `/version.json` con el sha, ruta de la SPA y 404 de assets). Guarda la imagen como
    `campodirecto-imagen-<sha>`.
- `.github/workflows/cd.yml`, que corre con una etiqueta `vX.Y.Z`:
  - Reutiliza CI, publica la imagen en GHCR y crea el Release con el zip de `dist`.
  - Espera la aprobación del entorno `produccion`, despliega (webhook opcional) y verifica `/salud` y la versión.
- `reportes/` en `.gitignore`.

## Cómo comprobarlo

1. Subir la rama y abrir el PR: en la pestaña Checks deben aparecer «Tipos, lint, pruebas y build» e «Imagen Docker y
   prueba de humo» en verde.
2. En la ejecución, sección Artifacts: `campodirecto-web-<sha>`, `reporte-pruebas-<sha>` y `campodirecto-imagen-<sha>`.
   Descargar el primero y abrir `version.json`: debe tener el sha del commit.
3. Ver que una falla bloquea: la rama `demo/prueba-fallida` debe dejar CI en rojo.

## Qué revisar con cuidado

- **Esta es la primera ejecución real en GitHub.** Los workflows se validaron contra el esquema oficial y los pasos del
  job `calidad` se ejecutaron en local con el mismo resultado, pero el job `docker` y `cd.yml` no se han ejecutado nunca.
- Las versiones de las acciones (`checkout@v5`, `setup-node@v5`, `upload-artifact@v4`, `docker/*`).
- Después de fusionar hay que configurar en GitHub la protección de rama, el entorno `produccion` y las variables
  (`docs/entrega-continua.md`).
