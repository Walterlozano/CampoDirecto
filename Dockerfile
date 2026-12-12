# syntax=docker/dockerfile:1

# Frontend de CampoDirecto: se compila con Node y se sirve como archivos estáticos con nginx sin privilegios.
# La imagen final no lleva Node, ni node_modules, ni el código fuente.

ARG NODE_VERSION=24.16.0
ARG NGINX_VERSION=1.31.7

# 1. Dependencias: capa aparte para que un cambio en src no vuelva a instalar todo.
FROM node:${NODE_VERSION}-alpine AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# 2. Compilación: revisa tipos y genera dist (npm run build).
FROM dependencias AS construccion
COPY . .
# Vite incrusta estas variables en el JavaScript al compilar. Son públicas por diseño:
# solo la URL de la API y la clave publicable (anon). Vacías, la app usa los datos de ejemplo.
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_PUBLISHABLE_KEY=""
# Commit del código (CI lo pasa con --build-arg); queda en /version.json y en la página /estado.
ARG VITE_VERSION=local
RUN npm run build

# Etapa opcional para CI: docker build --target pruebas .
FROM construccion AS pruebas
RUN npm run lint && npm test

# 3. Producción: nginx sin root (usuario 101, puerto 8080).
FROM nginxinc/nginx-unprivileged:${NGINX_VERSION}-alpine AS produccion
COPY docker/nginx/frontend.conf /etc/nginx/conf.d/default.conf
COPY --from=construccion /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/salud || exit 1
