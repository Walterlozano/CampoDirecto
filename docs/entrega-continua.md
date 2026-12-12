# Integración y entrega continua

## Flujo completo

```
 rama feature/… ─► Pull Request ─► CI ─► revisión ─► merge a main ─► CI ─► etiqueta vX.Y.Z ─► CD ─► aprobación ─► despliegue ─► verificación
   (persona)        (persona)    (auto)  (persona)    (persona)     (auto)    (persona)       (auto)   (persona)      (auto)         (auto)
```

| Paso | Quién | Qué pasa | Control de calidad |
|---|---|---|---|
| 1. Rama y commits | Persona | Trabaja en `feature/…`, `fix/…`, `docs/…` o `ci/…` ([CONTRIBUTING.md](../CONTRIBUTING.md)) | `npm run lint && npm test` antes de subir |
| 2. Pull Request | Persona | Llena la plantilla: problema, cambios, cómo comprobar, qué revisar | — |
| 3. CI en el PR | **Automático** | `ci.yml`: tipos, oxlint, pruebas, build, imagen Docker y prueba de humo | Cualquier fallo deja el PR en rojo |
| 4. Revisión | **Persona** (otro integrante) | Lee el código, prueba siguiendo «Cómo comprobarlo», aprueba o pide cambios | Al menos 1 aprobación (protección de rama) |
| 5. Merge a `main` | Persona | Solo si CI está en verde y hay aprobación | Protección de rama |
| 6. CI en `main` | **Automático** | Mismo `ci.yml`; deja `campodirecto-web-<sha>` y `campodirecto-imagen-<sha>` | — |
| 7. Decidir entregar | **Persona** | Crea la etiqueta: `git tag v0.5.0 && git push origin v0.5.0` | Revisa que `main` esté en verde |
| 8. CD | **Automático** | `cd.yml`: vuelve a correr CI completo, publica la imagen en GHCR (`:v0.5.0` y `:<sha>`) y crea el Release con `campodirecto-web-v0.5.0.zip` | Si CI falla, no se publica nada |
| 9. Migraciones | **Persona** | Si la versión trae archivos nuevos en `supabase/migrations`, aplicarlos en el proyecto de producción (SQL Editor, en orden) **antes** de aprobar | Riesgo R3 |
| 10. Aprobar despliegue | **Persona** (revisor del entorno `produccion`) | GitHub pausa el job `desplegar` hasta que alguien apruebe | Revisión humana obligatoria |
| 11. Despliegue | **Automático** | Llama a `DEPLOY_HOOK_URL` con la imagen nueva (o avisa que se haga a mano) | — |
| 12. Verificación | **Automático** | Espera a que `URL_PRODUCCION/version.json` tenga el nuevo commit y que `/salud` responda | Si no coincide, el job falla |

## Artefactos identificables

| Artefacto | Dónde | Nombre | Identifica la versión con |
|---|---|---|---|
| Build web (`dist`) | Actions → ejecución → Artifacts | `campodirecto-web-<sha>` | Nombre y `version.json` dentro |
| Reporte de pruebas (JUnit) | Actions → Artifacts | `reporte-pruebas-<sha>` | Nombre |
| Imagen Docker (tar.gz) | Actions → Artifacts (7 días) | `campodirecto-imagen-<sha>` | Nombre y etiqueta `campodirecto/frontend:<sha>` |
| Imagen publicada | GitHub → Packages (GHCR) | `ghcr.io/<dueño>/<repo>/frontend:vX.Y.Z` y `:<sha>` | Etiquetas y `org.opencontainers.image.revision` |
| Release | GitHub → Releases | `vX.Y.Z` con `campodirecto-web-vX.Y.Z.zip` | Etiqueta git y commit en las notas |

Además, la app publicada muestra su versión en `/version.json` y en `/estado`.

## Configuración en GitHub (una vez, hecha por el equipo)

1. **Protección de `main`** (Settings → Branches → Add rule):
   - Require a pull request before merging, con 1 aprobación.
   - Require status checks to pass: `Tipos, lint, pruebas y build` y `Imagen Docker y prueba de humo`.
   - Do not allow bypassing the above settings.
2. **Entorno `produccion`** (Settings → Environments): Required reviewers con al menos un integrante. Así se exige la
   decisión humana del paso 10.
3. **Variables** (Settings → Secrets and variables → Actions → Variables), todas públicas:
   - `SUPABASE_URL`: URL del proyecto.
   - `SUPABASE_PUBLISHABLE_KEY`: clave publicable.
   - `URL_PRODUCCION`: dónde queda la app, sin `/` final.
4. **Secreto** (opcional): `DEPLOY_HOOK_URL`, el webhook de despliegue del servidor elegido (Render, Railway, un VPS con
   un script…). Sin él, el job avisa que el despliegue se hace a mano.
5. **Permisos de Actions** (Settings → Actions → General): «Read and write permissions» no hace falta; cada workflow
   pide solo los permisos que usa (`packages: write` para la imagen y `contents: write` para el Release).

La clave `service_role` **nunca** se configura en GitHub ni en el frontend.

## Despliegue manual (sin webhook)

En el servidor, con Docker y el `compose.yaml` del proyecto:

```bash
docker pull ghcr.io/<dueño>/<repo>/frontend:v0.5.0
# en compose.yaml, servicio frontend: image: ghcr.io/<dueño>/<repo>/frontend:v0.5.0 (y quitar build:)
docker compose up -d frontend
curl -fsS https://<dominio>/salud && curl -fsS https://<dominio>/version.json
```

## Volver atrás

La imagen anterior sigue en GHCR con su etiqueta. Se despliega `:<versión anterior>` por el mismo camino (webhook o
manual). Si la versión mala incluía una migración, se escribe una migración nueva que la compense: nunca se edita una ya
aplicada.

## Lo que no se automatiza, y por qué

- **Aplicar migraciones en producción**: cambia datos reales y requiere la contraseña de la base de datos, que no debe
  estar en GitHub. Lo hace una persona, que además verifica después.
- **Aprobar el despliegue**: es la decisión de negocio de cuándo sale una versión.
- **Revisar el PR**: CI comprueba que el código funciona; una persona comprueba que hace lo correcto.
